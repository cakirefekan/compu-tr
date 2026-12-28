# P2a spec: views, view display, annotation, schedules, modify tools

Status: spec for two engineers (A and B, §13), written 2026-12-28 on top of P1 (base branch
`claude/keen-snyder-efeba9`, commit 216a4ce). Read with `p1-spec.md` (the kernel this builds on), `behaviour-map.md`
§11–§24 (what each concept mirrors in the other program, with pages and quotes), `ifc-map.md` §8 (what the IFC export
does and does not carry) and `objectives.json`.

Ground rules carried from P1, binding:

- Plain JS ES modules, no build step; the kernel (everything outside `ui/`, `views/pane.js`, `view3d.js`) runs in node
  without a DOM. TR (default) and EN from the first commit; every string in `strings.js`.
- The tool's UI, file names, titles and identifiers never name the other program or its maker (`tests/brand.test.mjs`).
  UI words are our own architecture/BIM words. No copied ribbon, icons, colours, dialogs or layout: words, not icons;
  P1's calm palette; our own dialogs (§11).
- Nothing from memory: a behaviour taught as the other program's comes from a row of `behaviour-map.md`. Where this spec
  says "our rule", the tool chooses and lessons do not present it as the program's.
- `core/` does not change in P2a, so `3d/` does not change (`git diff claude/keen-snyder-efeba9 -- 3d core` stays empty).
  Mesh slicing and the drawing pipeline live in `bim/public/app/views/`. If something must go into `core/` after all,
  it is its own commit with `node scripts/sync-core.mjs`, all 3d tests and benches recut, langcheck and pdfcheck, agreed
  by both engineers first.
- The project stays immutable (P1 §4): every operation returns a new project; refusals throw
  `ModelError {code, key, args}` and change nothing.

P2a objectives (35), from the CertBody PDF (objectives.json):
1.8.b 1.8.c 1.8.d 1.8.e 1.8.f 1.8.g 1.8.h · 2.2.a 2.2.b 2.2.c 2.2.d 2.2.e 2.2.f 2.2.g 2.2.h · 2.3.a 2.3.b 2.3.c ·
3.1.a 3.1.b 3.1.c 3.1.d 3.1.e · 3.2.a 3.2.b 3.2.c 3.2.d · 3.3.a 3.3.b 3.3.c 3.3.d · 3.4.a 3.4.b 3.4.c · 3.5.
Not in P2a: 3.6.a, 3.6.b (sheets, title blocks), revisions, printing: P2b.

**Done bar (P2a)**: every P2a objective can be done in the tool's UI, shown by a kernel test and a browser check named
in `tests/coverage.json`; and each has a tutorial, a mirror task in the other program ending in an export (IFC4 for model
changes, PDF for views and annotation, delimited text for schedules; with the checker where feasible, else a self-check
list, §9) and at least four questions (`tests/lesson-coverage.test.mjs`).

## 1. Files

A = engineer A, B = engineer B (§13).

```
bim/public/app/
  views/                       (A) everything about views; kernel except pane.js
    model.js                   view, template and override operations (pure), names, defaults, deletion cascade
    effective.js               effective(p, viewId): template merged, dependent resolved; visibility rules
    frame.js                   coordinate frame of a view: model <-> view plane
    range.js                   plan view range -> absolute heights; the 2 m wall rule; the adjusted floor range
    cut.js                     slice a mesh by a plane, clip faces by planes, project faces (pure geometry)
    render.js                  drawing(p, ev, viewId, opts) -> Drawing (display list); annotation drawer registry
    svg.js                     Drawing -> SVG nodes (screen) or an SVG string in paper mm (PDF)
    refs.js                    references for dimensions and align: find, resolve, describe
    export.js                  viewsPdf(p, ev, viewIds, opts) -> Uint8Array (core/pdf.js sheetsPdf)
    pane.js                    (DOM) a 2D view on screen: pan, zoom, pick, preview, snaps (replaces plan.js createPlan)
  modify.js                    (A) trim/extend, align, offset, mirror, split, array, scale, pin, clipboard, paste aligned
  annot/                       (B) annotation elements, kernel
    model.js                   addText, addTag, tagAll, tagRoom, addDimension, addDetailLine, addRegion, addDetail,
                               addInsulation, addModelText, setTagValue, setDimensionValue, witness lines
    text.js                    text layout: lines, wrapping, alignment, width factor (a width table, no DOM)
    dims.js                    dimension geometry: segment values, witness lines, string layout
    constraints.js             locks, equalities, alignments: check and propagate (§5.3)
    draw.js                    the annotation drawers registered into views/render.js
  schedule.js                  (B) schedules: add, set, rows(), setCell(), toText()
  model.js                     (A+B, small) CATEGORIES, pinned checks, the afterMove hook, remove() cascades
  library.js params.js         (B: annotation families; A: view-related bits) new system and loadable families
  evaluate.js                  (A) unchanged for model elements; annotation categories get empty geometry
  project-file.js              (A) VERSION 2, MIGRATIONS[1], validate() for views, templates, schedules, annotations
  plan.js                      (A) retired at the end of A's week 1: its drawing rules move into views/render.js
  tools.js                     (A) works on the active view; modify tools added
  annot-tools.js               (B) text, tag, tag all, room tag, dimensions, witness lines, detail line, region,
                               component, insulation, model text
  view3d.js                    (A) view properties: style, section box, camera, overrides, temporary hide/isolate
  ui/
    views.js                   (A) open views (tabs), the 2D pane and 3D pane, active view, the view strip
    viewprops.js               (A) the view's properties in the right panel when nothing is selected
    vg.js                      (A) visibility and graphics dialog; element overrides from the selection
    templates.js               (A) view templates: list, editor with Include boxes, apply, assign, create from view
    newview.js                 (A) new plan / ceiling plan / drafting view dialogs; duplicate menu; PDF export dialog
    schedule.js                (B) schedule view (table, editable cells), schedule properties dialog
    annotprops.js              (B) annotation blocks in the properties panel (text box, alignment, leader, tag, dims)
    browser.js                 (A+B) tree: Views by kind (A), Schedules (B), Templates (A), families as before
    main.js state.js           (A) S.view (active view) replaces S.level; S.temp (session view state); S.clip
  check/                       (B) schedule.js (delimited text checker); lessons.js gains P2a lessons
                               (A) IFC checks for lesson 08 next to ifccheck.js
bim/public/vendor/liberation/  (A) copied from 3d/public/vendor/liberation (two TTFs and their licence), for PDF export
bim/public/licenses/index.html (A) Liberation Sans entry (licenses.test.mjs)
bim/tests/                     §12
bim/lessons/08-… 14-…          §9 (A: 08–10, B: 11–14)
```

Core modules used, unchanged: `core/pdf.js` (`sheetsPdf` takes SVG strings: text stays text, lines keep their mm
widths), `core/plan2d.js` (`chains`, `labelSpot`, `segX`, `lineX`, `pointSegDist`, `perpFoot`, `offset`, `extendTo`,
`trimAt`), `core/mesh.js` (`triangulate`, `faceNormal`), `core/units.js`, `core/zip.js`.

## 2. Data model

Lengths cm, z up, angles degrees (as P1). **View coordinates** `[u, v]` are cm in a view's plane (§2.1.1). Paper sizes
(text, ticks, line weights, annotation crop margin) are mm on paper; at a view's scale 1:s they are `mm * s / 10` cm.

### 2.1 View

Views are not elements: they have no family or type and `evaluate.js` does not evaluate them. They live in
`project.views`, take ids from the project counter with the prefix `v`, and are changed only through `views/model.js`.

```js
View = {
  id: "v12", kind, subtype, name,            // name unique among all views (NAME_TAKEN; our rule)
  level?: levelId,                           // plan, ceiling
  scale: integer,                            // 1:scale, 1..5000
  detail: "coarse" | "medium" | "fine",
  style: "wireframe" | "hidden" | "shaded" | "consistent",
  display: "normal" | "halftone" | "none",   // Display Model (behaviour-map §11)
  range?: Range,                             // plan, ceiling
  underlay?: { base: levelId | null, top: levelId | null, orient: "down" | "up" },     // plan, ceiling
  section?: { a: [x,y], b: [x,y], look: 1 | -1, z0, z1, far },   // section and elevation (and their callouts):
                                             // the line a→b in plan; look 1 = the left side of a→b is looked at;
                                             // z0..z1 absolute vertical extent; far = Far Clip Offset (cm)
  farClip?: "clip" | "clipLine" | "none",    // Far Clipping (behaviour-map §13)
  crop: { on: bool, visible: bool, annotation: bool, box: [u0, v0, u1, v1], pad: mm },
  box3d?: { on: bool, lo: [x,y,z], hi: [x,y,z] },          // 3d: section box
  camera?: { eye: [x,y,z], target: [x,y,z], persp: bool, fov: 50 },   // 3d; no camera = the orbit view
  parent?: viewId,                           // callout: the view it was drawn in
  primary?: viewId,                          // dependent view: its primary (§3.8)
  template: templateId | null,               // assigned (linked) template
  overrides: { cat: { [category]: Ovr }, el: { [elementId]: Ovr } },
  refCallouts: [{ box: [u0, v0, u1, v1], target: viewId }]  // reference callouts drawn in this view
}
kind    ∈ "plan" "ceiling" "section" "elevation" "callout" "drafting" "3d"
subtype   plan "floor"; ceiling "ceiling"; section "building" | "wall" | "detail"; elevation "exterior" | "interior";
          callout "detail" | "view"; drafting "drafting"; 3d "default" | "camera"
Range   = { top: Pl, cut: Pl, bottom: Pl, depth: Pl },  Pl = { level: levelId | null, offset: cm }   // null = own level
Ovr     = { visible?: bool, halftone?: bool,
            proj?: { color?: "#rrggbb", weight?: 1..8, dash?: "solid" | "dash" | "dot" },
            cut?:  { color?, weight?, dash? }, fill?: { color? }, transparency?: 0..100,
            detail?: "coarse" | "medium" | "fine" }      // detail: category overrides of model categories only
```

A callout draws as its parent's kind (`effective().drawAs` is "plan", "ceiling", "section" or "elevation" taken from
the parent); a detail callout has the detail defaults (scale 1:20, fine, annotation crop on). A section with
subtype "detail" is listed with detail callouts in the tree (behaviour-map §13: "Detail sections appear in the Detail
Views branch.").

#### 2.1.1 View frames (`views/frame.js`)

```js
frameOf(p, view) -> Frame
Frame = {
  drawAs,                          // "plan" | "ceiling" | "section" | "elevation" | "drafting" | "3d"
  origin: [x,y,z], u: [x,y,z], v: [x,y,z], w: [x,y,z],   // orthonormal; w points from the view plane to the viewer
  toView([x,y,z]) -> [u, v, d],    // d = distance into the view (>= 0 beyond the plane)
  toModel([u, v], d = 0) -> [x, y, z],
  level?: levelId, z?: number      // plan and ceiling: the level and the absolute cut height
}
```

- plan: origin (0, 0, zcut), u = +x, v = +y, w = +z (looking down), d = zcut − z.
- ceiling: u = +x, v = +y as in the plan (our rule: the ceiling plan is drawn in the plan's layout, not mirrored),
  w = −z, d = z − zcut.
- section, elevation: origin = a at z = 0, u = unit(b − a), v = +z, w = the horizontal normal of a→b on the side
  opposite to the looked-at side; d = distance from the section line towards the looked-at side.
- drafting: origin 0, u = +x, v = +y, no model.
- 3d: `drawAs: "3d"` only (3D views take no annotations).

Annotations store view coordinates; in plans and ceilings these are model x, y, so a plan's notes keep their places
when the cut height changes.

### 2.2 ViewTemplate

```js
ViewTemplate = {
  id: "v30", name, for: "plan" | "ceiling" | "section" | "elevation" | "3d",
  include: { scale, detail, display, style, range, underlayOrient, farClip, catOverrides },   // booleans (Include)
  values:  { scale, detail, display, style, range, underlayOrient, farClip, catOverrides }    // catOverrides: {cat: Ovr}
}
```

`project.templates`, prefix `v`. Element overrides are never part of a template (behaviour-map §17). A property with
`include: false` is not set by applying the template and stays editable in an assigned view.

### 2.3 Annotation elements and model text

Annotation elements are **elements** (in `project.elements`) of new categories, so selection, delete, move, copy, undo,
the type editor and the properties panel work for them as for model elements. Each has `geom.view` (its view) and its
points in that view's coordinates. They are never in the IFC (ifc-map §8); `evaluate.js` gives them empty geometry;
their drawing is computed by `annot/draw.js` from the evaluated model.

New categories in `model.js CATEGORIES`:

| Category | Family (kind) | Type (T) and instance (I) parameters | geom |
|---|---|---|---|
| `text` | "Text" (system) | T: font ("sans" \| "serif" \| "mono"), size (mm, 2.5), bold, italic, underline (yesno), widthFactor (0.1–10, 1), background ("opaque" \| "transparent"), border (yesno), arrow ("arrow" \| "dot" \| "none"), color. I: text, hAlign ("left" \| "center" \| "right"), vAlign ("top" \| "middle" \| "bottom"), keepReadable (yes), rotation | `{view, at: [u,v], width: mm (0 = no wrap), leaders: [{kind: "one" \| "two", side: "left" \| "right", attach: "top" \| "middle" \| "bottom", pts: [[u,v], ...]}]}` |
| `tag` | loadable: "Door tag", "Window tag", "Room tag", "Wall tag", "Column tag", "Component tag" | T: label (parameter keys shown, e.g. `["mark"]`; room `["name", "number"]`), showArea (yesno, rooms), size (mm), arrow. I: orientation ("horizontal" \| "vertical"), leader (yesno), leaderEnd ("attached" \| "free") | `{view, host: elementId, at: [u,v], elbow?: [u,v], end?: [u,v]}` |
| `dimension` | "Dimension" (system) | T: tick ("arrow" \| "slash" \| "dot"), weight (1–8), extension (mm), textSize (mm), font, digits (0–3), unit ("project" \| "m" \| "cm" \| "mm"), eqText ("EQ") | `{view, kind: "aligned" \| "linear" \| "angular" \| "radial" \| "diameter", refs: [Ref], at: [u,v], axis?: "h" \| "v", eq: bool, locks: [bool per segment]}` |
| `detailline` | "Detail line" (system) | T (line styles): weight (1–8), dash, color; types "Thin", "Medium", "Wide", "Dashed" | `{view, a, b}` or an arc `{view, c, r, a0, a1}` (a full circle: 0..360) |
| `region` | "Filled region" (system), "Masking region" (system) | T: pattern ("solid" \| "diagonal" \| "cross" \| "dots" \| "none"), masking (yesno), weight, color; the masking region's one type: pattern none, masking yes. I: area (RO) | `{view, loops: [outer, ...holes]}` (closed, simple) |
| `detail` | loadable detail components (library: "Break line" line-based; "Brick 2D", "Stud 2D", "Wood blocking", "Concrete 2D" point-based) | T: width, depth (cm, model size: they scale with the model, behaviour-map §22) | `{view, at, rotation}` or `{view, a, b}` |
| `insulation` | "Insulation" (system) | I: width (cm), bulge (ratio 1/x, 3) | `{view, a, b}` |
| `modeltext` | "Model text" (system) | T: font, size (cm), depth (cm). I: text, level, offset, rotation, hAlign | `{at: [x,y]}`: a model element on a level, not view-owned |

Also a round column type for radial/diameter dimensions (§5.3): template `column.round` in the column family's library
("Round column", diameter parameter; plan outline a 32-gon with an arc reference).

`Ref` is defined in §8.4. Tag families and detail components are JSON in `library.js` (2D polylines in a unit box). A
new project loads the door, window and room tags (our rule) and no detail component.

### 2.4 Schedule

```js
Schedule = {
  id: "s3", name, category,        // "door" "window" "room" "wall" "floor" "ceiling" "roof" "column" "component"
                                   // "stair" "ramp" "railing"
  fields: [{ key, heading?: string, hidden?: bool }],   // a built-in parameter key of the category, or
                                                        // "family" "type" "familyType" "level" "count"
  filters: [{ key, op: "eq" | "ne" | "gt" | "lt" | "contains" | "begins", value }],   // at most 8, all must hold
  sort: [{ key, desc: bool, header: bool, footer: bool, blank: bool }],               // at most 4 (our rule)
  itemize: bool, grandTotals: bool
}
```

`project.schedules`, prefix `s`. In the other program a schedule is a view; ours is a separate list shown in the tree
under Schedules, since it has none of the graphic view properties.

### 2.5 Constraints

```js
Constraint = { id: "c4", kind: "lock" | "eq" | "align", refs: [Ref], view: viewId, dim?: dimensionId, seg?: index,
               value?: cm }     // lock: the locked distance; align: 0
```

`project.constraints`, prefix `c`. A dimension's `locks` and `eq` are always in step with entries here (`annot/model.js`
writes both). Align with Lock adds `kind: "align"`. Solver: §5.3.

### 2.6 Element additions

- Any element may carry `pinned: true` (top level, not a parameter).
- The P1 room parameter `tag` (yesno, the plan label) goes: the migration replaces it by room tag elements (§10).

### 2.7 The project, version 2

```js
Project = { ...P1 fields, version: 2, views: [View], templates: [ViewTemplate], schedules: [Schedule],
            constraints: [Constraint] }
```

## 3. Views: kernel behaviour (`views/model.js`, `effective.js`, `range.js`) — A

### 3.1 Creating views

```js
addPlan(p, {level, kind: "plan" | "ceiling", scale = 100, name?}) -> [p, id]
addSection(p, {a, b, look = 1, z0, z1, far = 1000, subtype = "building", scale = 100, name?}) -> [p, id]
addElevation(p, {at: [x,y], dir: angle, width = 1200, far = 2000, subtype = "exterior", scale = 100}) -> [p, id]
addCallout(p, parentId, {box, subtype: "detail" | "view", scale?}) -> [p, id]
addRefCallout(p, parentId, {box, target}) -> p     // target: a detail section, a detail callout or a drafting view
                                                   // (behaviour-map §13); any other: REF_TARGET
addDrafting(p, {name, scale = 10}) -> [p, id]
add3D(p, {camera?}) -> [p, id]                     // no camera: the default 3D view (one per project, reused)
```

- Defaults (our rules unless behaviour-map says otherwise): `detail` from the scale (1:200 and smaller coarse, 1:50 to
  1:199 medium, larger fine); `style: "hidden"`; `display: "normal"`; `farClip: "clipLine"`; plan range
  `top = {next level up, 0}` (none: `{null, 300}`), `cut = {null, 120}`, `bottom = {null, 0}`, `depth = bottom`
  (behaviour-map §12: by default depth = bottom); ceiling range `bottom = {null, 0}`, `cut = {null, 120}`, `top` as the
  plan's, `depth = top` (it looks up); crop: plans off; sections, elevations, callouts on and visible, box = the drawn
  extent; `annotation` off in primary views, on in dependents and callouts (behaviour-map §15).
- Elevations: `section.a`, `.b` = at ∓ width/2 across `dir`, `look` towards `dir`; z0 = lowest level − 100,
  z1 = highest level + 400 (recomputed when levels change, unless the user dragged the crop).
- Names (our words): plan "<level name>", ceiling plan "<level name> (tavan)" / "(ceiling)", a second plan of a level
  " (2)", " (3)"; "Kesit 1" / "Section 1"; "Görünüş 1" / "Elevation 1", and for a new project "Kuzey", "Güney", "Doğu",
  "Batı" / "North", "South", "East", "West"; "Ayrıntı 1" / "Detail 1"; drafting as typed; "3B" / "3D" for the default,
  "3B 1" / "3D 1" for cameras.
- `createProject` (P1) now also makes a floor plan and a ceiling plan per level with `makePlan`, the four elevations
  (default template has four, behaviour-map §13) facing a 10 × 10 m area at the origin, and the default 3D view.
  "Fit elevations" (a UI command, our helper) moves the four around the model. `addLevel` with `makePlan` makes its two
  plans (our rule; behaviour-map §12 UNVERIFIED); `removeLevel` (still refused while constrained, P1) removes its plans
  and their annotations.

### 3.2 Editing a view

```js
setView(p, id, patch) -> p     // any field but id/kind; validated; template-controlled fields refused (CONTROLLED
                               // {field}); a dependent's non-own fields refused (DEPENDENT)
renameView(p, id, name) -> p
removeView(p, id) -> p         // cascades: its callouts (behaviour-map §13), its dependents, its annotations,
                               // reference callouts pointing to it, the constraints of removed dimensions
setRange(p, id, range) -> p    // plan: top >= cut >= bottom >= depth (absolute); ceiling: depth >= top >= cut >= bottom
                               // (RANGE_ORDER {a, b})
```

### 3.3 Range resolution (`views/range.js`)

```js
rangeOf(p, eff) -> {top, cut, bottom, depth, up}      // absolute z; up = ceiling plan
classify(p, ev, eff, el) -> "cut" | "proj" | "beyond" | null
```

Rules (behaviour-map §12, built as quoted): an element whose z-extent contains `cut` is cut, except walls lower than
200 cm, which are projection; between `bottom` and `cut` (ceiling plans: `cut` and `top`) projection; between `depth` and
`bottom` beyond; floors, stairs and ramps wholly below `bottom` but above `bottom − 122` are projection (the adjusted
range); anything else is not drawn. Grids and levels are datums (§3.7).

### 3.4 Effective properties and visibility (`views/effective.js`)

```js
effective(p, viewId) -> Eff
  // Eff = the View with: an assigned template's included values; a dependent's primary values (all but name and crop);
  //       drawAs; controlled: Set<field>; dependent: bool; annotHost: viewId (the primary for a dependent)
visibility(p, ev, eff, el, temp?) -> { visible, halftone, proj, cut, fill, transparency, detail, hiddenBy }
  // precedence (a subset of behaviour-map §17's list): element override > category override (the template's when it
  // includes catOverrides, else the view's) > defaults. temp (session): {hide: {cats, els}, isolate: {cats, els},
  // reveal: bool, props: patch}; reveal: hidden items shown (hiddenBy set, drawn in colour), others halftone.
  // An annotation whose host is not visible is not visible (behaviour-map §15).
```

Templates:

```js
addTemplate(p, {name, for, from?: viewId}) -> [p, id]   // from a view: its values, include all true (our rule)
setTemplate(p, id, patch) -> p
applyTemplate(p, viewId, templateId) -> p               // copies included values once, no link (behaviour-map §17)
assignTemplate(p, viewIds, templateId | null) -> p      // link; included fields become controlled (read-only)
removeTemplate(p, id) -> p                              // assigned views keep the values as their own (our rule)
```

Overrides and hiding:

```js
setOverride(p, viewId, {cat} | {el}, ovr | null) -> p   // null clears; a template-controlled category refused
hide(p, viewId, {cats?, els?}) -> p                     // = visible: false overrides (hide in view)
unhide(p, viewId, {cats?, els?}) -> p
applyTemp(p, viewId, temp) -> p                         // temporary hide/isolate made permanent (as overrides)
```

Temporary hide/isolate, reveal and temporary view properties are UI session state (`S.temp[viewId]`), never in the
project or the file; opening or creating a project drops them (behaviour-map §17). Exports use the project only (our
rule).

### 3.5 Crop

`crop.box` is in view coordinates. The model crop clips model items and detail items (detail lines, regions,
components, insulation) at the box; the annotation crop (the box grown by `pad` mm) drops a text, tag or dimension whose
bounding box is not wholly inside (behaviour-map §15). Turning crop on in a plan sets the box to the drawing's extent.
3D views have no annotation crop and no annotations.

### 3.6 Markers of other views

Drawn in our own graphics (not the other program's symbols):

- section and elevation lines and arrows: in plan and ceiling views whose [bottom, top] overlaps the section's [z0, z1]
  (for elevations: the quoted arrowhead rule, behaviour-map §13), and in sections/elevations that the line crosses (as
  a vertical line); a double click opens the view; ends, `look` and depth dragged in the plan change the section.
- callout boxes in the parent view and its dependents; reference callouts in the view that owns them.
- the view's own crop box when `crop.visible`; its handles change `crop.box`.

### 3.7 Datums in sections and elevations

Levels are drawn in sections and elevations as horizontal lines across the crop with name and elevation; grids crossing
the section line as vertical lines with their bubble. Dragging a level line vertically sets its elevation (objective
2.1.b "in a view", which P1's README left for P2). Grids are not dragged there.

### 3.8 Duplicating (behaviour-map §16)

```js
duplicateView(p, id, mode: "plain" | "detailing" | "dependent") -> [p, newId]
```

- plain: a copy of the view's own fields (template link and overrides kept; name + " (2)"), no annotations.
- detailing: plain plus a copy of every annotation it owns (new ids, `geom.view` = new view; tags keep their hosts,
  dimensions their refs; constraints of copied dimensions copied).
- dependent: `{id, kind, subtype, name, crop, primary: id, overrides: {cat: {}, el: {}}, refCallouts: [], template:
  null}`; refused for a dependent (DEPENDENT_OF_DEPENDENT), drafting and 3D views (our rules). Everything else and all
  annotations come from the primary; an annotation drawn in a dependent is stored with `geom.view` = the primary.

## 4. Rendering (`views/render.js`, `cut.js`, `svg.js`, `view3d.js`) — A

### 4.1 The display list

```js
drawing(p, ev, viewId, {temp, lang, sel, forExport}) -> Drawing
Drawing = { viewId, frame, scale, extent: [u0,v0,u1,v1], crop: {model: box | null, annot: box | null}, items: Item[] }
Item = {
  el?: elementId | viewId,          // what a click selects (a marker's view id opens that view)
  layer: "underlay" | "fill" | "beyond" | "proj" | "cut" | "datum" | "detail" | "anno" | "marker" | "crop",
  d?: string,                       // SVG path data in view coordinates (u right, v up; svg.js flips v)
  fill?: "#rrggbb" | "white" | null, hatch?: "diagonal" | "cross" | "dots",
  stroke?: "#rrggbb" | null, w?: 1..8, dash?: "solid" | "dash" | "dot" | "dashdot",
  halftone?: bool, hidden?: bool, sel?: bool,
  text?: { at: [u,v], lines: [string], size: mm, rot: deg, anchor: "start" | "middle" | "end",
           valign: "top" | "middle" | "bottom", font, bold, italic, underline, widthFactor }
}
```

Weights 1..8 are paper widths in mm `[0.09, 0.13, 0.18, 0.25, 0.35, 0.5, 0.7, 1.0]` (our table). Hatches are emitted as
clipped line items by the producer (`core/pdf.js` does not draw pattern fills).

```js
toNodes(drawing, {px}) -> SVGElement[]          // screen: <g data-id> per element, a class per layer, stroke widths from
                                                // the table (non-scaling strokes), halftone = 50% opacity
toSvgString(drawing, {lang}) -> {svg, paper}    // PDF: mm, true scale, the crop (else the extent) centred on the
                                                // smallest landscape paper A4..A1 that fits; the view name and scale at
                                                // the bottom left (no title block: P2b); too big for A1: SCALE_TOO_LARGE
```

### 4.2 Plans and ceiling plans

The P1 rules (`plan.js draw()`) move into `render.js` with the view range in place of `CUT = 120`:

- walls (`classify()`): cut walls at medium/fine as P1 (body, layers, core, the gaps of inserts the cut passes), at
  coarse one outline filled solid dark (behaviour-map §17: layers not shown at coarse); cut outline weight 6, layer
  lines 3 (medium) or 2 (fine); projection walls outline weight 3; beyond weight 2 dashed.
- doors, windows, openings: P1 symbols; at coarse frame lines dropped, swing kept (our rule).
- floors, ceilings, roofs, columns, components, stairs, ramps, railings, rooms, separation lines: P1 rules with the
  level tests replaced by `classify()`; cut roofs and columns get their cut outline from `cut.js slice()` at `cut`,
  weight 6. Rooms keep their fill; their names and numbers come from room tags (B).
- ceiling plans (`up`): cut walls as plans; ceilings in [cut, top] outlined weight 3 with a light fill; floors,
  furniture, stairs below the cut not drawn; doors as the wall gap only (our rule).
- grids on every plan (weight 2, dash-dot, bubbles as P1); model text of the level (weight 3).
- overrides per item from `visibility()`; a category detail override replaces the view's detail for that category.

Underlay (2.3.b): with `underlay.base`, that level's plan (orient "down": a plan range from base to top; "up": a ceiling
range) is drawn first in layer `underlay`, halftone, without annotations (behaviour-map §17).

### 4.3 Sections, elevations and their callouts

For every model element with solids (`ev.geom(id).solids`; P1 walls, floors, roofs and ceilings have one solid per
layer, `part` = the layer function):

1. Clip each solid's faces to the view volume: d ≥ 0, d ≤ far (unless `farClip: "none"`), z0 ≤ z ≤ z1, and the crop box
   in u, v when crop is on (`cut.js clipFaces(mesh, planes) -> faces`, Sutherland–Hodgman per planar face).
2. Section cut (sections only; elevations do not cut): `cut.js slice(mesh, plane) -> loops` (face/plane segments chained
   with `plan2d.chains`, tolerance 0.05 cm) drawn in layer `cut`: coarse: solid dark fill and one outline per element;
   medium/fine: each layer filled with its material colour lightened, fine adds a diagonal hatch on structure layers
   (our rule); outline weight 6, layer boundaries weight 2.
3. Projection: the clipped faces facing the viewer (normal · w > 0), projected to (u, v), sorted by mean depth far to
   near, drawn as polygons: hidden line: white fill + weight 3 edges; shaded: material colour × |normal · w|;
   consistent: flat material colour; wireframe: no fill, every face's edges (back faces too).
4. Far clip with line: a weight 2 line along the far plane's trace on the clipped faces.
5. Datums §3.7, markers §3.6, annotations §4.6.

The painter's order is exact for faces that do not overlap in depth and good enough for walls, slabs and boxes;
interpenetrating long faces may draw in the wrong order (OUT). Target: 300 elements at 1:100 in under 150 ms in node
(reported by `views-render.test.mjs`; it fails only above 500 ms).

### 4.4 3D views (`view3d.js`)

The P1 three.js view renders 3D views: `update(p, ev, eff, sel, temp)`; styles: wireframe (edges only), hidden (white
faces and edges), shaded (P1 look), consistent (flat material colours, no lighting); section box: six `THREE.Plane`s
as `clippingPlanes` on every material (`renderer.localClippingEnabled`), and a box drawn with a handle on each face
dragged along its normal (writes `box3d` on pointer up: one history step); camera: `persp` → `PerspectiveCamera` at
`eye` looking at `target`; orbit in a camera view moves `eye` around `target` (written back on pointer up). Visibility
and halftone (opacity 0.3) from `visibility()`.

### 4.5 Drafting views

Only annotation and detail items: no model, no markers except reference callouts.

### 4.6 Annotations in a drawing

```js
registerAnnot(category, drawer)        // B registers text, tag, dimension, detailline, region, detail, insulation
drawer(p, ev, eff, el, ctx) -> Item[]  // ctx: {frame, scale, mm(mmOnPaper) -> cm, values(id), visible(id),
                                       //       resolve(ref) (refs.js), lang}
```

`render.js` calls the drawer for every element with `geom.view` = the view's `annotHost`; detail items go to layer
`detail` (clipped by the model crop), texts/tags/dimensions to `anno` (subject to the annotation crop rule);
`visibility()` applies (an annotation category can be hidden like any other).

### 4.7 PDF export (`views/export.js`)

```js
viewsPdf(p, ev, viewIds, {lang, date}) -> Promise<Uint8Array>   // one page per view: core/pdf.js sheetsPdf with
                                                                // toSvgString() of each view's drawing
```

Fonts from `vendor/liberation/` (copied from `3d/public/vendor/liberation/` with its licence; on the licences page). Every
font choice is written as Liberation Sans (bold where bold); the UI says so next to the font choice. 3D views are not
exported to PDF in P2a (OUT).

## 5. Annotation: kernel behaviour (`annot/`) — B

### 5.1 Text (3.1)

```js
addText(p, {view, type, at, text, width = 0, values?}) -> [p, id]
setTextBox(p, id, {at?, width?, rotation?}) -> p   // a width on a non-wrapping note makes it wrapping (behaviour-map §18)
addLeader(p, id, {kind: "one" | "two", side, attach, pts}) -> p;  removeLeader(p, id, i) -> p
addModelText(p, {type, level, at, text, values?}) -> [p, id]
```

- Size: the type's `size` is mm on paper (behaviour-map §18: the printed size); model size follows the view's scale.
- Layout (`annot/text.js`): lines split at "\n", wrapped at `width` mm with a width table of Liberation Sans advances
  (U+0020–U+024F, a JSON file generated once from the TTF by a test helper and committed; no DOM) × widthFactor; line
  height 1.2 × size; anchors from hAlign/vAlign; `keepReadable` adds 180° when the rotation is in (90°, 270°].
- Text types are ordinary types of the system family "Text": duplicated, renamed and edited in P1's type editor.
- Model text: plans of its level draw the text at model size; 3D draws a plane at `at` with the text on a canvas texture
  (`view3d.js`, DOM side) and a thin box of `depth`; sections do not draw it (OUT); not in IFC (ifc-map §8).

### 5.2 Tags (3.2)

```js
addTag(p, {view, host, type?, at, values?}) -> [p, id]   // type: the loaded tag family of the host's category;
                                                         // none loaded: NO_TAG_FAMILY (behaviour-map §19)
tagAll(p, ev, {view, categories, only?: ids, leader, length, orientation}) -> [p, ids]
    // every visible, untagged element of those categories in the view (or of `only`), at its label point: rooms
    // plan2d.labelSpot of the loop; doors/windows the opening's centre moved out of the wall; walls the location line's
    // middle; columns/components the centre
tagRoom(p, ev, {view, point}) -> [p, id]                 // the room whose loop holds point; several: the first (as quoted)
tagText(p, ev, tagId) -> string                          // the host's values, formatted
setTagValue(p, ev, tagId, key, text) -> p                // instance parameter → setParam; type parameter → setTypeParam
                                                         // (the UI confirms with the count of elements, our rule)
```

- P1's "tag on placement" box of the room tool now adds a room tag in the active view.
- Marks: `addDoor`/`addWindow` give `mark` the next unused integer in the category (behaviour-map §19); a duplicate typed
  later is a warning (`issue.MARK_TAKEN`). Room numbers keep P1's uniqueness error.
- Deleting a host deletes its tags (`remove` cascades); a tag whose host is hidden or cropped is not drawn.

### 5.3 Dimensions and constraints (3.3)

```js
addDimension(p, ev, {view, kind, refs, at, axis?, type?}) -> [p, id]
    // aligned/linear: >= 2 parallel line refs or points; angular: 2 line refs; radial/diameter: 1 arc ref
dimValues(p, ev, dimId) -> number[]                      // cm per segment, or degrees
setDimensionValue(p, ev, dimId, seg, value, movingEl) -> p
    // movingEl: the selected referenced element (behaviour-map §20); refused when the segment is locked (LOCKED) or
    // movingEl is not one of the segment's two refs (NOT_REFERENCED); it moves along the dimension's normal, then
    // constraints propagate
setLock(p, ev, dimId, seg, on) -> p;  setEq(p, ev, dimId, on) -> p      // eq on: the string is equalised at once
addWitness(p, ev, dimId, ref) -> p;  removeWitness(p, dimId, i) -> p;  moveWitness(p, ev, dimId, i, ref) -> p
```

Radial and diameter (3.3.a lists them) need arcs, which P1's model does not have (curved walls are chains): P2a adds
arc and circle detail lines (§2.3) and the round column type; radial and diameter dimensions take their arc refs.

Solver (`annot/constraints.js`), small and deterministic (our design; behaviour-map §20 quotes only the outcome):

```js
enforce(p, prevP, ev) -> p        // throws ModelError CONSTRAINT_CONFLICT; nothing changes then
addConstraint(p, c) -> [p, id];  removeConstraint(p, id) -> p
```

1. Every operation that moves elements (P1 move, rotate, reshape, drag, level elevation; modify.js; setDimensionValue)
   ends through one hook in `model.js`, `afterMove(p, prevP)`, which finds the moved elements by comparing their
   geometry with `prevP` and calls `enforce`. So no operation has to be changed one by one.
2. Each constraint relates refs along one axis (the dimension's normal n in its view): lock: (r2 − r1)·n = value;
   align: = 0; eq: consecutive gaps equal.
3. Propagation: a queue of moved elements; for each constraint touching one, the referenced elements that did not move
   are translated by the moved one's delta projected on n (lock, align), or the inner refs are spaced evenly between the
   first and the last (eq). An element that would move twice by different deltas → CONSTRAINT_CONFLICT. Elements that
   can move: walls (both ends), grids, columns, components, separation lines, detail lines and components, texts; a door
   or window moves along its host (`t`) when n lies along the host, otherwise conflict; levels move by elevation
   (sections/elevations).
4. At most 200 constraint visits per edit (cycle guard); beyond: conflict.
5. Deleting a dimension with a lock or EQ: `remove` refuses (CONSTRAINED); the UI asks and calls
   `remove(p, ids, {unconstrain: true})`, which removes the constraints too (our rule: no hidden constraints;
   behaviour-map §20 says the program keeps them unless Unconstrain is chosen). Deleting a referenced element removes
   the constraints naming it and its witness line; a dimension left with fewer than two refs is removed.

### 5.4 Detail items (3.5)

```js
addDetailLine(p, {view, type, a, b} | {view, type, c, r, a0, a1}) -> [p, id]
addRegion(p, {view, type, loops}) -> [p, id]          // closed, simple, holes inside: SKETCH_* errors (P1 codes)
addDetail(p, {view, type, at, rotation} | {view, type, a, b}) -> [p, id]
addInsulation(p, {view, a, b, width, bulge}) -> [p, id]
```

Drawing (`annot/draw.js`): detail lines by their type; regions filled by pattern (hatch lines clipped to the loops),
masking regions white with no outline (outlined thin only when selected, on screen); detail components from their
library polylines scaled by width/depth (model size); insulation as a row of loops along a→b, height `width`, loop length
`width / bulge` (our drawing).

## 6. Modify tools (`modify.js`) — A

All return projects, refuse pinned elements with PINNED (except the moves the pin page allows, behaviour-map §23),
keep hosted elements with their hosts, and end through `afterMove` (§5.3). Linear elements: wall (location line),
separation, grid, straight detail line, sketched railing (first or last segment), insulation. Each registers
`registerLinear(category, {get(e) -> [a, b], set(p, e, [a, b]) -> p, space: "plan" | "view"})` (B registers detail lines
and insulation).

```js
trimExtend(p, ev, {mode: "corner", a: {id, keep: [x,y]}, b: {id, keep}}) -> p
trimExtend(p, ev, {mode: "single", boundary: id, target: {id, keep}}) -> p
trimExtend(p, ev, {mode: "multiple", boundary: id, targets: [{id, keep}]}) -> p
trimExtend(p, ev, {mode: "multiple", boundary: id, box: [[x,y],[x,y]], start: [x,y]}) -> p
    // on the elements' infinite lines; the end on the kept side moves to the crossing; a box keeps the parts on the
    // side where the box started (behaviour-map §23); parallel: NO_INTERSECTION
align(p, ev, {view, reference: Ref, target: Ref, lock = false}) -> p
    // the target moves along the reference's normal until its ref coincides; a wall-end target extends the wall
    // instead (behaviour-map §23); lock adds an "align" constraint (B's addConstraint)
offset(p, ev, {ids, dist, side: [x,y], copy = false, chain = false}) -> [p, newIds]
    // linear elements; side: a point on the side to move toward; chain: walls joined end to end with the picked one
    // (P1's chain finder) offset together, joins kept
mirror(p, ev, ids, {a, b}, {copy = true}) -> [p, newIds]
    // points reflected; walls swap a/b so the exterior stays outside; doors/windows toggle flipHand; rotations
    // r → 2·axisAngle − r; room points reflected; level values kept. Copy on by default (our reading of the page)
split(p, ev, id, at: [x,y], {gap = 0}) -> [p, [id1, id2]]
    // walls, separation and detail lines, sketched railings; gap 0 or 0.16..30.48 cm (GAP_RANGE; the quoted 1/16 in to
    // 1 ft converted); a wall's inserts go to the part holding them, one across the point: SPLIT_THROUGH_INSERT;
    // constraints move to the part holding the ref; attachments copied to both parts
array(p, ev, ids, {kind: "linear", vector: [dx,dy], count, moveTo: "second" | "last"}) -> [p, newIds]
array(p, ev, ids, {kind: "radial", center: [x,y], angle, count, moveTo: "second" | "last"}) -> [p, newIds]
    // count = members including the original (our rule; behaviour-map §23 UNVERIFIED); second: vector/angle is one
    // step; last: the whole span over count − 1 steps. Copies are not grouped (groups OUT)
scale(p, ev, ids, origin: [x,y], factor) -> p
    // walls, separation and detail lines only (SCALE_KIND); walls of one base level (SCALE_LEVELS); factor > 0;
    // positions and lengths scale about origin, thicknesses do not
pin(p, ids) -> p;  unpin(p, ids) -> p
clip(p, ids, viewId) -> Clip      // a JSON copy of the elements (with hosted ones), their source level and view
pasteAligned(p, ev, clip, {mode: "levels", levels} | {mode: "same"} | {mode: "current", view}
                         | {mode: "views", views} | {mode: "pickedLevel", level}) -> [p, newIds]
    // levels, pickedLevel (an elevation view): model elements only (VIEW_SPECIFIC); level constraints shift by the
    // elevation difference (a top constraint maps to the level at the same difference, else unconnected with the same
    // height); plan position unchanged. same: same coordinates and levels. current, views: annotation elements only
    // (MODEL_ELEMENTS), into views with the same drawAs, same view coordinates; tags whose host is not visible in the
    // target are dropped (reported)
```

P1's `move`, `rotate`, `remove`, `reshape` and the drag handles refuse pinned elements (PINNED); for `remove` the UI asks
"unpin and delete?" (behaviour-map §23: the program warns). Columns with Moves with grids, and anything a level's
elevation moves, still move when pinned (as quoted).

## 7. Schedules (`schedule.js`) — B

```js
addSchedule(p, {category, name?, fields?}) -> [p, id]   // default fields: door/window: mark, familyType, width,
                                                        // height, level; room: number, name, area, level
setSchedule(p, id, patch) -> p                          // filters ≤ 8 (TOO_MANY_FILTERS), sort ≤ 4, keys checked
removeSchedule(p, id) -> p;  renameSchedule(p, id, name) -> p
fieldsOf(p, category) -> [{key, label, scope, kind, readOnly}]    // built-ins of the category's templates + family,
                                                        // type, familyType, level, count
rows(p, ev, id) -> { head: [label], rows: Row[] }
Row = { kind: "header" | "item" | "footer" | "blank" | "total", cells: [{text, value, key, editable}], ids: [elementId] }
setCell(p, ev, id, rowIds, key, text) -> p
    // parsed by the field's kind (units, TR/EN numbers); instance parameter: setParam on every id of the row (the UI
    // confirms when more than one); type parameter: setTypeParam once (behaviour-map §21: it propagates);
    // read-only: READ_ONLY
toText(rowsResult, {delimiter: "\t" | "," | ";" | " ", qualifier: '"' | "'" | "", headers: "one"}) -> string
```

Rules: filters compare the field's value (lengths in cm, areas cm²; text case-sensitive, behaviour-map §21; a filter
may use a hidden field); sort by the listed keys (text in natural order, numbers numerically); itemize off collapses
rows with equal sort values (no sort keys: one row, as quoted); a collapsed row shows a value only where all its
elements agree, else "—" (our rule, as the properties panel); count = elements in the row; footers: title (the sort
value), count, totals of length/area/volume/count fields; grand totals last. Values formatted with `core/units.js` in
the project's units and the UI language. Schedules are computed, never stored, so they follow every change.

## 8. The view API that B builds on (A delivers it first; frozen after A's week 1)

A contract: A implements it with tests before B uses it; later changes are agreed by both engineers in writing (in the
merge request text).

### 8.1 Reading views

```js
import * as VM from "./views/model.js";
VM.views(p) -> View[]                 // ordered: plan, ceiling, section, elevation, callout, drafting, 3d; then name
VM.view(p, id) -> View | undefined
VM.annotHost(p, viewId) -> viewId | null   // a dependent's primary; null for 3d
VM.canAnnotate(view) -> bool          // plan, ceiling, section, elevation, callout, drafting
import { effective, visibility } from "./views/effective.js";   // §3.4
import { frameOf } from "./views/frame.js";                     // §2.1.1
```

### 8.2 Hooks

```js
import { registerAnnot } from "./views/render.js";   // §4.6 (annot/draw.js calls it at import)
import { registerLinear } from "./modify.js";         // §6
import { afterMove } from "./model.js";               // §5.3 (B writes it; P1 operations and modify.js call it)
```

### 8.3 The 2D pane (DOM, `views/pane.js`)

```js
createPane(svgEl) -> Pane
Pane = {
  show(p, ev, viewId, {sel, temp}),        // draws drawing() through svg.js
  toView(clientX, clientY) -> [u, v], toScreen([u, v]) -> {x, y}, px(n) -> cm,
  preview(items: Item[]),                  // transient items, same Item shape
  hit(clientX, clientY) -> elementId | viewId | null,
  addSnaps(provider),                      // provider(p, ev, viewId) -> [{at: [u,v], kind, el}] merged into snapping
  fit(), on(event, fn)                     // "pick", "dblpick" (opens a marker's view), "viewchange"
}
```

P1's tools move onto `Pane` (they call `toView` instead of `toModel`; in plans the numbers are the same).

### 8.4 References (`views/refs.js`)

```js
Ref = { el: elementId, kind: "face" | "center" | "core" | "end" | "axis" | "point" | "arc" | "level" | "grid" | "line",
        side?: "ext" | "int" | "a" | "b", i?: index }
refsAt(p, ev, viewId, [u, v], tolCm) -> Ref[]   // nearest first: wall finish faces, core faces, centre, ends; grids;
                                                // levels (sections); detail lines; column/component centres and faces;
                                                // door/window centres; arcs (round columns, detail arcs)
resolve(p, ev, viewId, ref) -> { line: [[u,v],[u,v]] } | { point: [u,v] } | { arc: {c, r, a0, a1} } | null
describe(p, ref, lang) -> string                // e.g. "Duvar: Temel duvar: Tuğla 19 — dış yüz"
```

A ref that no longer resolves returns null; the dimension drops that witness line (§5.3).

### 8.5 Session state (UI)

`S.view` (the active view), `S.temp[viewId]` (§3.4), `S.clip` (the clipboard), `S.open` (open view tabs). B's tools read
`S.view` and call `commit()` as P1's tools do.

## 9. Mirror tasks, checkers and lessons

| Lesson | Objectives | Author | Mirror task: export | Check |
|---|---|---|---|---|
| 08-modify-tools | 1.8.b–1.8.h | A | IFC4: walls trimmed to corners, a wall offset 2.0 m, a mirrored wing, a wall split with a 2 cm gap, 5 columns arrayed at 3 m, 6 components in a radial array, a wall scaled ×2, ground-floor walls pasted to the upper level (selected levels) | checker (IFC): counts, positions, lengths, gap, storeys. Pin and align-lock *(nc)*: self-check |
| 09-views | 2.2.a–2.2.h | A | PDF: floor plan, ceiling plan, section, elevation, detail callout, drafting view, 3D view with a section box, camera view, cropped plan, dependent view | self-check list (PDF text UNVERIFIED, behaviour-map §24) |
| 10-view-display | 2.3.a–2.3.c | A | PDF: a plan at 1:50 fine; one with a category hidden and an element halftone; one with an assigned template; one with an underlay; one with a changed view range | self-check list |
| 11-text-tags | 3.1.a–3.1.e, 3.2.a–3.2.d | B | PDF of the annotated plan + door schedule TXT (marks edited through tags) + room schedule TXT (a number edited in a room tag) | checker (TXT) for 3.2.d; PDF self-check |
| 12-dimensions | 3.3.a–3.3.d | B | IFC4 (walls equally spaced by EQ, a wall moved by a typed dimension value) + PDF | checker (IFC): spacing, position; PDF self-check for kinds, types, witness lines |
| 13-schedules | 3.4.a–3.4.c | B | TXT: door schedule (fields, filter on a level, sorted, grouped by type with count, itemize off), window schedule with an edited value | checker (TXT): headings, filter, order, grouping, counts, edited values |
| 14-detailing | 3.5 | B | PDF of a wall detail callout: detail lines, a filled region, a masking region, a component, insulation | self-check list |

- **Schedule checker** (B; `app/check/schedule.js`, also run by each lesson's `check.mjs`): `readDelimited(text)` finds
  the delimiter (tab, comma, semicolon, space) and qualifier (", ', none) from the first lines and returns rows;
  `checkSchedule(rows, expect, lang)` compares headings (trimmed, case-insensitive, the expected words of both
  languages), row counts, the order of a column, values (numbers with either decimal separator, units stripped) and
  returns errors and warnings like `checkLesson`. Fixtures: a hand-written passing TXT per lesson; the test derives
  failing variants (as P1's IFC fixtures). No export from the other program has been checked yet: the parser is lenient
  and expectations that depend on its unverified format (extra header rows, blank lines, totals) are warnings.
- Lessons as P1 (Diátaxis parts TR/EN, `sources.md` with every page and quote, `questions.json` with ≥ 4 questions per
  objective, front matter `objectives: [...]`); mirror tasks add front matter `export: ifc | pdf | txt` and
  `check: auto | self`. `lessons/README.md` gets the P2a table. Questions cite `sources.md#A…` rows or
  `behaviour-map.md §11`–`§24`.

## 10. Project file version 2 (`project-file.js`) — A

`VERSION = 2`; `MIGRATIONS[1] = (o) => o2`:

1. `views`: a floor plan and a ceiling plan (defaults §3.1) per level with `makePlan !== false`; four elevations around
   the model's bounding box + 3 m; the default 3D view. `templates: []`, `schedules: []`, `constraints: []`.
2. Rooms: for each room whose `values.tag !== false`, a room tag in the floor plan of its level at the room's point (the
   room tag family loaded if missing, from `library.js` as `loadFamily` does); the `tag` key removed from rooms' values
   and from the room family's params.
3. Doors and windows without a `mark` get the next numbers in element order (§5.2).
4. `version: 2`; `next` continues for the new ids.

`validate()` adds: view ids unique; kinds and subtypes known; levels, parents, primaries, templates and ref-callout
targets resolve; scale an integer 1..5000; ranges ordered; crop boxes finite; templates' `for`, include and value keys;
schedules' categories and keys, ≤ 8 filters, ≤ 4 sorts; annotation elements' `geom.view` names a view that can annotate;
tag hosts exist; dimension refs name existing elements; constraints name existing dimensions and elements. A version-1
file is migrated, then validated (file-v2.test). The autosave key stays; an old autosave migrates on load.

## 11. UI

Our own layout and look, P1's style (words, not icons; calm palette). Changes:

- **Project tree** (left): Views by kind (Kat planları / Floor plans, Tavan planları / Ceiling plans, Kesitler /
  Sections, Görünüşler / Elevations, Ayrıntılar / Details (detail callouts and detail sections), Çizim görünüşleri /
  Drafting views, 3B / 3D), dependents indented under their primary; Listeler / Schedules; Görünüm şablonları / View
  templates; then families and materials as P1. Double click opens; a small menu per view: Open, Duplicate ▸ (Plain /
  With annotation / Dependent, our words), Rename, Delete, Template ▸ (Apply…, Assign…, None, Make a template from this
  view).
- **Views area** (centre): open views as tabs above the drawing; P1's "2D / both / 3D" choice stays ("both": the active
  2D view beside the active 3D view). A thin strip under the tabs, in words: scale, detail level, style, crop on/visible,
  and two menus: "Geçici gizle/ayır" / "Temporary hide/isolate" (hide/isolate category or element, Reset, Make
  permanent) and "Gizlileri göster" / "Show hidden". A temporary state frames the drawing in our accent colour with a
  label naming the state.
- **Properties** (right): nothing selected → the active view (`ui/viewprops.js`): identity, scale, detail level, display
  model, style, range (four rows: level + offset), underlay, crop (on, visible, annotation), far clip, section box and
  camera (3D), template (name, Assign, Apply); controlled rows greyed with "şablondan / from template"; a "Temporary
  properties" switch to change controlled rows for the session. With a selection: P1's blocks, B's annotation blocks,
  and a "Bu görünümde / In this view" block: Hide, Halftone, Override… (element overrides), Pin/Unpin.
- **Visibility and graphics** (`ui/vg.js`, from the view's properties): a table of model categories and one of
  annotation categories: Visible, Halftone, Projection line (colour, weight, pattern), Cut line, Fill colour,
  Transparency, Detail level (model only); Reset per row; template-controlled → read-only with the template's name.
- **Templates** (`ui/templates.js`): list, new (from the active view), duplicate, rename, delete; editor with one row per
  property and an Include box per row.
- **Tools**: the strip follows the active view. Plans keep P1's model tools (ceiling plans: ceiling and grid only).
  Every 2D view gets the annotation group (B): Yazı / Text, Etiket / Tag, Hepsini etiketle / Tag all, Mahal etiketi /
  Room tag, Ölçü ▸ / Dimension ▸ (hizalı / aligned, yatay-dikey / linear, açı / angular, yarıçap / radial, çap /
  diameter), Çizgi / Detail line, Taralı alan / Filled region, Örtü / Masking region, Ayrıntı bileşeni / Detail
  component, Yalıtım / Insulation, Model yazısı / Model text (plans). A view group (A): Kesit / Section, Görünüş /
  Elevation, Ayrıntı çerçevesi / Callout (detail, view, reference), Kamera / Camera (plans), Yeni plan… / New plan…,
  Yeni çizim görünüşü… / New drafting view…. A modify group in plans and for annotation selections (A): Kırp/Uzat ▸
  (köşe, tek, çok), Hizala, Ötele, Aynala ▸ (eksen seç, eksen çiz), Böl, Aralıkla böl, Dizi ▸ (doğrusal, dairesel),
  Ölçekle, Sabitle / Çöz, Kopyala, Hizalı yapıştır ▸ (seçili katlara, aynı yere, bu görünüme, seçili görünümlere,
  seçilen kata). Tool options sit in the strip (copy, count, move to second/last, gap, numerical/graphical, lock).
- **Schedules** (`ui/schedule.js`, B): a schedule opens as a tab: a table with sticky headings; writable cells edited in
  place (Enter commits, Esc cancels; a multi-element row asks); read-only cells greyed; a row click selects its
  elements, "Show in model" opens a plan with them selected; "Properties…" opens a dialog with Fields (available →
  shown, up/down, heading), Filter (8 rows), Sort/Group (4 rows: key, order, header, footer, blank; itemize; grand
  totals); "Export" writes TXT (tab) or CSV.
- **PDF**: a top bar button exports the active 2D view or a chosen list (a dialog with check boxes).
- Keys (listed in the Keys dialog): Esc and Delete as P1 (Delete removes annotation elements too); typed values + Enter in
  the tools (offset distance, array count, scale factor, gap, dimension value); Tab cycles candidate references while
  dimensioning (our rule; Tab's quoted job is "Advance through options", behaviour-map §10).
- Every new string in `strings.js` TR/EN; the brand test stays green.

## 12. Tests

Kernel (`for t in bim/tests/*.test.mjs; do node $t; done`), new files:

| File | Owner | Checks |
|---|---|---|
| views-model.test.mjs | A | each kind created with its defaults and names; unique names; setView validation, CONTROLLED, DEPENDENT; removeView cascades (callouts, dependents, annotations, reference callouts); addLevel/removeLevel make/remove plans |
| view-range.test.mjs | A | rangeOf absolute heights; RANGE_ORDER; classify: cut, proj, beyond, the 2 m wall rule, the 122 cm floor/stair/ramp rule; the ceiling plan looks up |
| views-render.test.mjs | A | plan items per category at each detail level (coarse solid outline, medium layers); a section through a two-level model: cut loop areas equal the wall layers' cross-sections, projection only in front, far clip drops far items; an elevation has no cut; model crop clips, annotation crop drops a text that touches it; underlay halftone; marker overlap rule; timing reported |
| templates.test.mjs | A | apply copies once (later template edits do not reach); assign links (they do) and makes fields controlled; Include off leaves a field editable; element overrides never in templates; removeTemplate keeps values |
| overrides.test.mjs | A | category and element overrides and precedence; hide/unhide; temporary hide/isolate/reveal through visibility(); applyTemp; annotations of hidden hosts not visible |
| duplicate.test.mjs | A | plain (no annotations); detailing (new ids, tags keep hosts, constraints copied); dependent (shared properties and annotations, own crop, an annotation added in it lands on the primary, DEPENDENT_OF_DEPENDENT) |
| callouts.test.mjs | A | detail and view callouts draw as their parent; deleting the parent deletes them; reference callout to a drafting view; REF_TARGET for a plan |
| view3d-props.test.mjs | A | section box and camera stored and validated; the default 3D view reused (kernel side, no WebGL) |
| modify.test.mjs | A | trim/extend corner/single/multiple (kept side, box start side); align: ends extend, centres move, lock holds after a move; offset numerical, copy, chain; mirror keeps exteriors outside and flips door hands; split with and without gap, inserts, GAP_RANGE; arrays linear/radial, second/last, counts, positions; scale walls/lines, SCALE_KIND, SCALE_LEVELS; pin refuses move/rotate/delete, a column with grids still moves; paste aligned to levels (constraints shifted), same place, views (annotations only) |
| file-v2.test.mjs | A | the P1 example project as a v1 file migrates (views, room tags, `tag` gone, marks given); a v2 round trip is deep-equal; invalid v2 paths (view refs, > 8 filters, dangling tag host) |
| text.test.mjs | B | layout: wrap width, anchors, width factor, keep readable; type duplicate/rename/edit through P1 type operations; leaders; model text placement |
| tags.test.mjs | B | NO_TAG_FAMILY; tagText for doors and rooms; setTagValue on instance and type parameters; tagAll only untagged visible elements of the categories, only the selected when asked; tagRoom picks one room; tags removed with their host; mark numbering and the duplicate warning |
| dims.test.mjs | B | aligned, linear, angular, radial, diameter values; setDimensionValue moves the selected ref only; LOCKED; NOT_REFERENCED; witness add/remove/move; dimension types |
| dim-constraints.test.mjs | B | a lock holds when one referenced wall moves (the other follows); EQ spacing; conflict refused with nothing changed; cycle guard; CONSTRAINED and unconstrain |
| detail.test.mjs | B | detail lines (straight, arc, circle); regions (loop validation, area with holes); masking; detail components keep model size at any scale; insulation items |
| schedules.test.mjs | B | fields per category; each filter operator, case sensitivity, ≤ 8; sort and then-by; itemize off collapses, no sort → one row; count, totals, grand totals; setCell instance (one, many) and type (all instances change); READ_ONLY; toText delimiters and qualifiers |
| schedule-check.test.mjs | B | readDelimited detects tab/comma/semicolon/space and quotes; checkSchedule passes the fixtures and fails the derived variants; the check page offers the P2a lessons and its expectations equal each lesson's expect.json |
| objectives.test.mjs (changed) | A | 28 `inP1` and 35 `inP2a`; every inP1/inP2a id in coverage.json with ≥ 1 kernel test and ≥ 1 browser check; no coverage key outside them |
| lesson-coverage.test.mjs (changed) | B | the bar for inP1 and inP2a ids; mirror tasks have `export` and `check` |
| brand, i18n, licenses, core-sync (existing) | both | stay green; licences list Liberation Sans |

`objectives.json`: each P2a entry gets `"inP2a": true` with `why` rewritten to say what the tool does; every other
entry `"inP2a": false`. `coverage.json` keeps P1's format (`file#name`; bench names quoted).

Browser checks (`node --experimental-websocket bim/tests/bench/<name>.mjs [http://localhost:PORT] [pictures]`; own Chrome
through `3d/tests/bench/chrome.mjs`; own php server when no URL is given; every check's name starts with its objective
id; no console errors):

| Bench | Owner | Default port | Does in the UI |
|---|---|---|---|
| views.mjs | A | 8290 | new floor and ceiling plan; a section and an elevation drawn and opened; detail, view and reference callouts; a drafting view; default 3D with a section box dragged; a camera; crop on and dragged, annotation crop; the three duplicates; a level dragged in a section |
| display.mjs | A | 8291 | scale, detail level, style; hide a category, halftone an element; temporary hide/isolate, reset, make permanent; show hidden and unhide; template made, assigned (rows greyed), applied; temporary properties; underlay; view range changed and a wall under 2 m drawn as projection |
| modify.mjs | A | 8292 | each modify tool once from the strip with typed values; pin/unpin; paste aligned to a level |
| annot.mjs | B | 8293 | text with a box, rotated, a leader, alignments, a text type duplicated and resized; tag by category, tag all, room tag, a door mark edited in its tag; each dimension kind, EQ, lock, a type, a witness line moved; detail line, region, masking region, component, insulation; model text |
| schedules.mjs | B | 8294 | door and window schedules from the dialog; fields, filter, sort/group, itemize off; a cell edited and the element changed in properties; TXT export read back by the checker |
| lessons-c.mjs | both | 8295 | tutorials 08–14 step by step (each author adds their lessons) |

The defaults are for a bare run only; engineers start their own php servers on the ports they are given and pass the
URL. Port 8095 is never used.

## 13. Work split

Both engineers branch from this spec's commit and merge into `p2a` in the order below. Shared files (`model.js`,
`library.js`, `params.js`, `strings.js`, `ui/browser.js`, `coverage.json`, `objectives.json`) take small separate hunks;
`strings.js` gets one block each (`// P2a views (A)`, `// P2a annotation (B)`).

**A — views and modify tools** (2.2.a–h, 2.3.a–c, 1.8.b–h; file v2; PDF; lessons 08–10):

1. Week 1, the contract B waits for: `views/model.js` (create, set, remove, names, defaults), `frame.js`,
   `effective.js`, `range.js`, `render.js` with `registerAnnot` and plans drawn through it (plan.js retired), `svg.js`,
   `pane.js`, `refs.js`, `project-file.js` v2 with the migration (A adds a minimal "Room tag" family to `library.js`
   with label `["name", "number"]`; B extends it later), `ui/state.js` `S.view`, `ui/views.js` tabs, `registerLinear`
   with walls, separation lines and grids. Tests: views-model, view-range, file-v2, views-render (plans). **§8 frozen at
   the end of week 1.**
2. Sections, elevations, callouts (`cut.js`, the painter), markers, datums and level drag, crop and annotation crop,
   duplicate, drafting, 3D view properties (section box, camera), underlay, templates and overrides with their UI,
   temporary states, PDF export (+ `vendor/liberation`, licences page).
3. Modify tools, pin, clipboard and paste aligned (align with Lock calls B's `addConstraint`; until it lands, the lock
   option is hidden and its test skipped with a note).
4. Lessons 08–10 (TR/EN, sources.md, questions, mirror tasks; lesson 08's IFC checks in `app/check/` and
   `lessons/08-…/check.mjs`), benches views/display/modify, coverage entries.

**B — text, tags, dimensions, schedules, detail items** (3.1.a–e, 3.2.a–d, 3.3.a–d, 3.4.a–c, 3.5; lessons 11–14):

1. Week 1, independent of A: `schedule.js` complete with tests (schedules need no views); the schedule checker and its
   fixtures; `annot/text.js` with the width table; annotation families and types in `library.js` / `params.js` (text,
   dimension, detail line with arcs, regions, masking, insulation, tag families, detail components, model text, round
   column); `annot/constraints.js` with tests on plain line refs.
2. On A's frozen §8: `annot/model.js`, `annot/draw.js`, `annot/dims.js`, tags, Tag all, room tags (taking over the
   migration's room tag family), the `afterMove` hook with `enforce`, `annot-tools.js`, `ui/annotprops.js`,
   `ui/schedule.js`, schedules in the tree.
3. Lessons 11–14, benches annot/schedules, coverage entries, the `lesson-coverage.test.mjs` change.

Who calls whom: A's `render.js` calls B's drawers; B's tools use A's `Pane` and `refs.js`; P1 operations and A's
`modify.js` end through B's `afterMove`; A's align-lock calls B's `addConstraint`; A's `duplicateView` and
`pasteAligned` copy B's annotations and constraints as data; schedules use nothing of A's. Merge order: A week 1 → B
week 1 (no overlap) → A step 2 and B step 2 in either order, each rebased on the other → modify tools after B's
constraints → lessons and coverage last. Every merge runs all the tests of the task's rules (3d and bim kernel tests,
`node scripts/sync-core.mjs --check`, the benches of the merged parts).

Estimate (code only, as the plan's table counts): A 3–4 person-weeks, B 3 person-weeks; each lesson with its sources and
questions about 2–3 days more.

## 14. OUT (not in P2a)

- Sheets, title blocks, view titles on sheets, activating views on sheets, revisions, printing (P2b).
- View filters, phases and phase filters, worksets, design options, linked models and imports (and their V/G tabs),
  parts visibility, discipline, colour schemes, shadows, sketchy lines, depth cueing, lighting, rendering, backgrounds,
  textures and realistic styles.
- Plan regions, scope boxes, true north, plan depth clipping, non-rectangular or split crop regions, matchlines, view
  references.
- Section and elevation heads as families; jogged section lines; interior elevation markers with several arrows (ours:
  one arrow per elevation); framing elevations; legends; graphical column schedules.
- 3D: walkthroughs, field-of-view handles, PDF of 3D views, orienting a 3D view to another view.
- Exact hidden-line removal in sections (the painter's order may fail for interpenetrating faces); true curves (P1's
  straight pieces).
- Text: curved leaders, list formatting, spell check, find/replace, fonts beyond the generic three (the PDF writes only
  the embedded sans), model text in sections and in IFC.
- Tags: editing tag labels (no family editor), keynotes, multi-category and material tags, tag on placement for
  categories other than rooms, tags of linked files.
- Dimensions: arc length, spot elevations/coordinates/slopes, baseline and ordinate strings, alternate units, hidden
  constraints after deleting a dimension, constraints in 3D, temporary dimensions made permanent, equality display
  options.
- Constraint solving beyond §5.3's propagation (a general solver and a family editor stay a post-pilot decision).
- Schedules: key schedules, material takeoffs, multi-category schedules, calculated and combined parameters,
  conditional formatting, embedded schedules, phases, schedule templates, the formatting/appearance tab, schedules on
  sheets, inserting rows, images.
- Detailing: repeating details, detail groups, a line style editor (ours are types), a fill pattern editor (fixed
  patterns), revision clouds.
- Modify: Group and Associate (arrays are not grouped or editable as arrays), Delete Inner Segment, splitting columns,
  scaling other elements, the arrays' Constrain option, copy between projects (the clipboard lives in the page), cut
  (Ctrl+X).
- IFC: views, annotations, schedules, constraints, pins, model text (ifc-map §8).
- `core/` changes; anything in `3d/`.

## 15. As built by engineer A: deviations from this spec (2026-12-28)

The view API of §8 is delivered as written; what differs or was added is listed here, so that engineer B builds on
the code as it is. Additions are compatible with the frozen contract (nothing of §8 was removed or renamed).

**API additions (§8):**

- `effective(p, viewId, temp?)`: the session state is an optional third argument; `temp.props` (temporary view
  properties) is applied on top. `visibility()` also returns `revealed` (hidden by an override, shown by Show hidden).
- `frameOf(p, viewOrEff)` takes a View or an Eff; plan frames carry `range` (rangeOf), section frames `length` and
  `ends` ([u at a, u at b]).
- `Item` gains `cls` (a class name on screen), `alpha` (a transparency override), `evenodd` (loops with holes),
  `host` (a tag's host: the screen group carries `data-host`), `loop` (a section cut loop) and `box` (a text's box, when
  B's layout knows it; the annotation crop uses it, else an estimate of 0.6 × size per letter). A layer `"over"` lies
  between `cut` and `datum`: plan symbols drawn over the cut walls (doors, windows, openings, stairs, ramps, railings,
  roofs, separation lines), as P1 drew them. In plans and ceiling plans the `datum` layer (grids) is drawn under the
  model (P1's order, and a click on a column at a grid crossing picks the column); in sections it stays on top.
- `toNodes()` groups consecutive items of one element in a layer under `<g class="el …" data-id>`; text items are SVG
  `<text>` with one `<tspan>` per line.
- `createPane(svg)` also offers `toModel` (= `toView`), `redraw()`, `view` (the viewport `{cx, cy, k}`), `drawing()`
  (the last Drawing), `viewId()`, `snapPoints(p, ev, viewId)` (what `addSnaps` providers give), and `render(p, ev,
  viewId, sel)` (P1's call). `preview()` takes Items or SVG nodes already in the pane's flipped space (P1's tools).
- `refs.js` also exports `refsOf(p, ev, viewId)` (every reference with its geometry). Ref kinds as §8.4; sections give
  levels, grids, wall faces the line crosses and floor/ceiling top and bottom faces.
- `model.js`: `afterMove(p, prev)` runs the hooks registered with `registerAfterMove(fn)`; B's `enforce` registers
  there (so model.js does not import annot/). `move`, `rotate`, `reshape` and every modify tool end through it; a
  level's elevation change does not yet (B: hook `setParam` when the solver needs it). Also `isPinned`, `refusePinned`.
- `views/model.js` has `placeTag(p, {view, host, at})` and `tagsOf(p, host, view?)`: a minimal tag element (used by
  the migration and the room tool's Tag on placement); B's `addTag` takes over. `render.js` registers a minimal `tag`
  drawer (a room's name, number and area; else the family's label keys) that B's `annot/draw.js` replaces by
  registering its own.
- Tag families (`library.js`: `tag.room`, `tag.door`, `tag.window`) store their label keys on the family
  (`family.label`); their template `tag` has `size`, `showArea`, `orientation`, `leader`. B extends both.
- `modify.js`: `pasteAligned` returns `[p, ids, {dropped}]` (the count of tags not pasted). Align with Lock writes the
  `align` constraint as data into `project.constraints` (B's `addConstraint` is not there yet); the Lock option is
  not shown in the interface until B's solver keeps it.

**Session state (§8.5):** `S.layout` is P1's "2D / both / 3D" choice (P1 called it `S.view`); `S.view` is the active
2D view, `S.view3d` the 3D view in the 3D pane, `S.open` the tabs, `S.temp[viewId]` the temporary state (with
`tempMode` while the Temporary properties switch is on), `S.clip` the clipboard. `S.level` follows the active view (a
plan's level), so P1's tools keep working.

**Behaviour, our rules where the spec left it open:**

- A level's Make plan view turned on or off afterwards makes or removes its two plans (`setParam`).
- A new project's plans are made after both levels exist, so the lower plan's range reaches the upper level.
- Crop turned on (or shown) without a box takes the drawing's extent (sections too).
- The elevation tool takes two clicks: the mark, then the direction it looks (in 90° steps).
- A view callout's scale is half its parent's; a dependent view is named "<primary> - 1".
- The PDF writes markers of other views but not the crop region; 3D views are refused (VIEW_KIND).
- A room's tag parameter is gone (§2.6); a room placed with Tag on placement gets a tag element in the active view, in
  the same step of undo.
- Deleting a pinned element asks first, then unpins and deletes (behaviour-map §23: the program warns).

**Not built yet (left for a later step; the objectives are covered without them):**

- Dragging a section's ends, look and depth in a plan (§3.6): a section is drawn again to change its line; its far clip
  offset is set in the properties.
- Dragging the section box's face handles in the 3D pane (§4.4): the box is set by numbers in the properties and drawn
  in the 3D pane.
- Non-perspective camera views: the `persp` flag is stored and shown; the 3D pane draws every camera in perspective.
- Trim/extend by a box (the kernel does it, `{box, start}`); the interface trims element by element.

## 16. As built by engineer B: deviations from this spec (2026-12-28)

Text, tags, dimensions and constraints, detail items and schedules are built on A's view API (§8, §15) without
changing it. What differs from §5, §7 and §11 or was added:

**Kernel (`annot/`, `schedule.js`):**

- `annot/model.js` is the one module to import: it pulls in `annot/constraints.js` (which registers `enforce` with
  `model.js registerAfterMove`) and `annot/draw.js` (which registers the drawers with `render.js registerAnnot`,
  replacing A's minimal tag drawer). `annot/dims.js` holds the dimension geometry (`measure`, `resolver`: every
  reference of a view resolved once per evaluation). `annot/widths.js` is generated by `tests/gen-widths.mjs` from
  `vendor/liberation` (U+0020–U+024F, regular and bold); `text.test.mjs` checks it against the fonts.
- `model.js` additions: `ensureFamily(p, libId)` (a library family installed when missing: projects made before the
  annotation families get them on first use, so the file format stays version 2 and needs no migration);
  `addElement(p, {type, category, values, geom})`; `registerReshape(category, fn)` (annotation shapes through
  `reshape`, so the select tool's handles work for them); `shift(p, ids, d)` (a move without the hooks, for the
  solver); `nextMark(p, cat)`; `remove(p, ids, {unconstrain})` (§5.3 rule 5: CONSTRAINED unless unconstrain;
  dimensions lose the witness lines of removed elements and go below two references; constraints naming removed
  elements go). `createProject` installs the annotation system families and loads the door, window and room tags
  after everything else, so the ids P1 and A's tests know are unchanged. A copied door or window takes the next mark.
- A text note's `at` is its anchor: the box's left edge, middle or right edge (hAlign) and top, middle or bottom
  (vAlign). The width is in mm on paper. A drawn text item carries `box` (with a 0.8 mm margin) for the annotation
  crop.
- A room tag shows name and number on one line (as P1's room label did; A's P1 bench reads it so), the area below
  when the tag type's `showArea` is on (A's library type has it on). Wall, column and component tags (new loadable
  families) show the type's name (label key `"type"`); typing a value for `"type"` in such a tag renames the type.
- Dimensions: an aligned or linear dimension's measuring direction points right (or up when vertical), and its
  references are kept sorted along it; values are signed in the stored order, shown unsigned. A witness line added
  inside a locked segment drops that lock (the dimension shows no lock it cannot draw: no hidden constraints).
  `setDimensionValue` moves the chosen element with `constraints.js moveAlong` (in sections the horizontal part moves
  in plan along the view's u axis, the vertical part moves a level's elevation) and then runs `afterMove`, so a
  level's elevation typed through a dimension does go through the solver (a level edited in the levels window still
  does not, §15).
- Solver (`enforce`): residual-based propagation of §5.3 (lock, align, eq); an element moved by the edit, pinned, or
  already moved by the solver is held; an inner EQ reference that moved carries the string (the ends move by its
  offset, then the free inner references are spaced again). A fix that does not reduce its constraint's error is a
  conflict. `setEq` equalises at once by running the solver as if the string's ends had moved.
- Schedules: `rows()` returns `{name, head, keys, rows}`; filters on numbers parse the typed value in the project's
  units, filters on everything else compare the text shown; `cellReach()` gives the count the interface asks about.
  `toText` writes CRLF lines.

**Interface:**

- The annotation tools sit in their own group of the tool strip (`annot-tools.js`; tools.js hands them the clicks,
  the preview, the hints, Tab, Enter and Esc). Their options are in the strip: the note's words (several lines) and
  its leader, a tag's orientation and leader, a component's rotation, insulation width and bulge, the model text.
  Witness lines have a tool of their own (add, delete, move) besides the list in the properties.
- A tag's values open with a double click on the tag (counted on pointerdown, because the first click redraws the
  view) and are also in the properties; a type value asks first with the count.
- A schedule opens in a panel over the views (a non-modal dialog), not in a tab: the tabs are views, and a schedule
  has none of a view's properties. The panel leaves the model usable (a row selects its elements; Show in model).
- The tree and the properties now scroll inside their row (`.body` grid row `minmax(0, 1fr)`; the properties never
  scroll sideways): a long properties panel was cut off at the window's bottom before.
- Model text stands in the 3D view as a thin box with the words on its front (a canvas texture).

**Not built (left for a later step):**

- The schedule checker of §9 (`app/check/schedule.js`, `schedule-check.test.mjs`) and the change of
  `lesson-coverage.test.mjs`: the lessons branch (`p2a-l`) carries its own delimited-text checker
  (`check/checks-p2a-b.js`) with lessons 11–13; they belong with that merge.
- Dragging a witness line's end with the mouse (the witness tool moves it to another reference instead); dragging a
  dimension's text apart from its line; curved leaders, keynotes, multi-category tags (OUT).

## 17. Integration of P2a (2026-12-28): what changed after §15 and §16

The lessons branch was merged (squashed, without its paused WIP commit) and both reviews' findings were worked
through. Changes to the tool, each with a kernel test or a browser check:

- A radial array takes its centre by a click (another click moves it) and its angle typed, then Enter (Enter alone takes
  the Angle option). With Last, a whole turn is shared by count steps; an angle that would put a member on the original
  is refused (ARRAY_OVERLAP). Our rules.
- Trim/extend and align of a wall end keep the wall's doors, windows and openings at their place in the plan.
- The project tree opens the view clicked (a second plan of a level used to open the first).
- A copied or pasted dimension carries no constraint and so shows no lock or EQ; an EQ whose constraint went with a
  removed reference is shown no more. Pasted doors and windows take the next mark, as copies do.
- Align shows Lock in the tool options (the solver of §16 keeps it).
- The four first elevations carry `section.fit` until edited; fitElevations moves only those, and growElevations moves
  them round the model when it reaches past them (run by the interface after every change, in the same undo step).
- A type change that leaves a door or window wider than its wall is refused (WALL_TOO_SHORT).
- A version-1 file gets the door, window and room tag families.
- A level's elevation set from the interface goes through afterMove (M.setParamMoving), so locked dimensions hold.
- A section line clicked in a plan shows handles for its ends and its depth. A camera with Perspective cleared is drawn
  in parallel projection. The 3D section box stays set by numbers (no drag handles): lesson 09 says so.
- A grid lying under a wall gives way to the wall when a modify tool picks a line.
- Turkish: a view is "görünüm", an elevation "görünüş"; a visual style is "Biçem".
