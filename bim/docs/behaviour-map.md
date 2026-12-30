# Behaviour map: the tool's rules, concept by concept

What the kernel and the interface do, one concept per section. These are the tool's own rules, written in our own
words. Section numbers are stable: questions (`behaviour-map.md §N`), code comments and the specs point to them.

## 1. Category, family, type, instance

| | |
|---|---|
| The tool | `Category › Family › Type › Instance` in `app/model.js`. Every element (also levels and grids) has a family and a type. Categories are fixed in code (wall, floor, roof, ceiling, door, window, column, component, stair, ramp, railing, room, opening, level, grid, separation). |

### System, loadable, in-place families

| | |
|---|---|
| The tool | `family.kind: "system" | "loadable"`. System families (wall, floor, roof, ceiling, stair, ramp, railing, level, grid, room, opening, separation) exist in every project and cannot be deleted; their types can be duplicated. Loadable families (door, window, column, component) come from the tool's own library (`app/library.js`, JSON) and are loaded into a project. **In-place families are not built**; the lesson explains them. |

## 2. Type parameters and instance parameters

| | |
|---|---|
| The tool | Every parameter definition has `scope: "type" | "instance"`. Type values live on the type object, instance values on the instance. The properties panel shows the two in separate, labelled blocks; the type block has an "Edit type" button that opens the type editor. |

### Editing a type changes every instance of it

| | |
|---|---|
| The tool | `setTypeParam(project, typeId, name, value)` re-evaluates all instances of the type (`instancesOf(typeId)`), and their geometry is rebuilt. The type editor shows "N instances will change" before saving. A test edits a wall type's layer and checks every wall of that type. |

### Duplicating a type

| | |
|---|---|
| The tool | `duplicateType(project, typeId, name)` copies all type values (layers included) under a new, unique name in the same family and returns the new type. The selected element is **not** switched to the new type automatically (our rule; the type editor asks). Since O-T the type editor's Duplicate gives the new type to the selected elements (a box, checked by default). Rename: `renameType`; names unique within a family. |

## 3. Formulas

| | |
|---|---|
| The tool | `app/formula.js`: `+ - * / ^`, unary minus, parentheses, `sqrt abs sin cos tan asin acos atan round roundup rounddown pi`, `if(c, a, b)`, `and or not`, comparisons `< > =`. **Left out in P1:** `log`, `ln`, `exp` (rarely needed in architectural families; easy to add later). `<=` and `>=` are rejected with a message that suggests `not(a > b)`. Names are case sensitive. Names with spaces are written as they are (`Rough Width * 2`); the tokenizer matches the longest known parameter name first. Function names are accepted in any case; the lessons write them in lower case. Rounding: round half away from zero (round(3.5) = 4, round(-3.7) = -4); roundup and rounddown go to the next integer up or down. |

### Units in formulas

| | |
|---|---|
| The tool | Dimensional analysis on `{L: exponent}` (length powers: number 0, length 1, area 2, volume 3) plus angle and Boolean kinds. Adding or comparing needs the same kind; multiplying adds the powers. A constant may carry a unit (`90 cm`, `2.4 m`, `30°`; the decimal separator in formulas is a point). **The tool does not guess**: a bare number is a plain number, and `Width + 10` is an error ("add a unit: 10 cm"), so that students write units. The result must match the parameter's kind (length into length, etc.). |

### Project units (display)

| | |
|---|---|
| The tool | Stored values are centimetres (core/units.js convention), square metres and cubic metres are derived. `project.units = {length: "m" | "cm" | "mm", digits}` changes only display and input parsing (core/units.js `show`, `parseLength`). |

## 4. Levels and level-based constraints

### Levels

| | |
|---|---|
| The tool | `level` element: `Name`, `Elevation` (instance), `Building Story` (yes/no), `makePlan` (whether it gets a plan in the plan-view list). Levels are added and edited in the level manager ("Levels and grids"; P1 has no level list in the 3D view, and editing a level in a section or elevation view arrives with those views in P2). Changing an elevation moves everything constrained to it. Deleting a level that constrains elements is refused with the list of elements (our rule). |

### Wall base and top

| | |
|---|---|
| The tool | Same four parameters plus `Unconnected Height`. `Top Constraint = null` means unconnected. Bottom z = base level elevation + Base Offset; top z = top level elevation + Top Offset, or bottom + Unconnected Height. Unconnected Height is read-only (computed) when a top level is set; Top Offset is disabled when it is not. |

### Wall attached to a floor or roof

| | |
|---|---|
| The tool | `attachTop(wallId, hostId)` / `attachBase`. An attached top follows the lower face of the host along the wall (sampled at the wall's ends and at the host's ridge/valley crossings), so a wall under a sloped roof gets a sloped top. `Top Is Attached` and `Base Is Attached` are read-only. Detach returns to the level constraints. Since O-T a wall's top takes several hosts (each part under a host follows it, the lowest where they overlap: our rule) and Detach all; one floor or ceiling over part of a wall attaches only that part. The base takes one host. |

### Wall location line

| | |
|---|---|
| The tool | `Location Line` instance parameter with six values (our own words in the UI: wall centre, core centre, outer finish face, inner finish face, outer core face, inner core face). The drawn line is the location line; layer offsets are computed from it. Flip mirrors the layers about it. Changing the type keeps the line where it is. |

### Floors, ceilings, roofs, rooms, stairs (level and offset)

## 5. Hosted elements cut their host

| | |
|---|---|
| The tool | Doors, windows and wall openings have `host` (a wall id) and a position along the wall's location line. The host's geometry is built with the hosted elements' cut boxes subtracted (in the kernel, as a 2D cut of the wall's elevation profile, so no boolean engine is needed for straight walls). Moving or deleting the wall moves or deletes its hosted elements (our rule). `Flip facing`, `Flip hand`, `pickNewHost(id, wallId)`. Shafts (`opening` with kind `shaft`) cut floors, ceilings and roofs between their base and top levels. |

## 6. Room-bounding elements

| | |
|---|---|
| The tool | `Room Bounding` yes/no instance parameter, default yes, on wall, floor, ceiling, roof, column. Room separation lines always bound. A room is placed by a point; its boundary is the smallest closed loop around that point in the plan graph made of the bounding walls' faces (the finish face facing the room; the tool has no other boundary location), columns' outlines and separation lines on the room's level. Rooms recompute when a bounding element changes. A room whose loop opens becomes "not enclosed" and keeps its point. Two rooms in one enclosed region each carry a warning (our own rule). The automatic ceiling uses the same finder without separation lines (it ignores them: our rule). |

## 7. Wall layers, core, function

| | |
|---|---|
| The tool | Type parameter `layers: [{function, material, thickness, core: bool}]`, from exterior to interior; core layers contiguous. Validation (errors, the type cannot be saved): core not empty, core layers thicker than zero, membrane thickness exactly zero, other layers at least 0.4 cm, function order not rising from core to each finish face (order: structure, substrate, thermal/air, finish 1, finish 2; membrane ignored). Total thickness is a read-only type value (`Width`). Floors, roofs and ceilings use the same layer list (no location line; floors measure down from the top face). |

## 8. Modify tools in P1

| | |
|---|---|
| The tool | `move`, `copy`, `rotate` on a selection; hosted elements follow their hosts; copies keep the type and get new marks/numbers. Rotate: a clicked direction (5° steps from the east) or a typed angle + Enter, counter-clockwise (our rule). Columns with **Moves with grids** (instance yes/no, default yes, our choice) follow the grids they stand on when a move, rotate or reshape changes them: on a crossing, to the new crossing; on one grid, the same place along it; columns moved by the same edit stay where it put them. Other modify tools are out of P1. |

## 9. Grids

| | |
|---|---|
| The tool | `grid` element: straight line in plan, `Name` (unique), bubble at start/end flags. Next name = increment of the last placed name (1 → 2, A → B, A1 → A2). Grids show on all levels (3D: vertical planes from the lowest to the highest level). |

## 10. Draw tools, keys and dragging (p1b, objective K03.d and the editing of placed shapes)

| | |
|---|---|
| The tool | **Arc**: the "Arc" box in the wall (line), polygon and railing (line) sketches makes the next piece an arc: its end, then a point it passes through, or a typed radius + Enter (the shorter arc, bulging toward the cursor). In floor, ceiling, roof and railing sketches the arc is kept as straight pieces of at most 15° (boundaries and paths get the points); a wall drawn so is, since O-T, one wall on a true arc (p2b-spec.md §16; older files keep their chains until "Make one arc wall"). **Pick lines** (floor, ceiling, roof, shaft): grid lines, wall location lines, separation lines and slab/roof edges, picked in order; line i meets line i+1 (trimmed or extended), Finish closes. **Shift** held: horizontal or vertical from the last point (drawing) or from the neighbouring point (dragging). **Tab**: on a wall in Select, highlights its chain of walls joined end to end (a click selects it all); in From walls it switches between the closed chain and one wall; while drawing it steps through the snap points within reach (Shift+Tab back). **Esc**: drops the arc or the sketch, a second Esc leaves the tool; in Select clears the selection. **Space**: a tap flips the selected wall, or a door's or window's facing; held with a drag it pans. **Dragging** in the plan: the selected element's handles (wall, stair, ramp, separation and grid ends; floor, ceiling, shaft and roof corners; sketched railing points; column, component and room points); a circle in a segment's middle adds a point. Snaps: other elements' points on the plan, grid ends and crossings, a point on a grid line, 5 cm steps. **Ramp by boundary**: start edge (two corners: the width), then the far edge (a rectangular boundary only). **Room tag**: "Tag on placement" box and a `Tag` yes/no instance parameter that shows or hides the plan label. |

## 11. Views and their properties (K10, K11.a)

| | |
|---|---|
| The tool | `View` objects in `project.views` (p2a-spec §2.1) with the same set of properties (our words in the UI). Properties of the active view show in the right panel when nothing is selected (our layout). |

## 12. Plan views and the view range (K10.a, K11.c)

| | |
|---|---|
| The tool | `range = {top, cut, bottom, depth}` each a level (or the view's level) plus an offset; validation top ≥ cut ≥ bottom ≥ depth (plans; mirrored for ceiling plans). Our defaults: top = next level up + 0 (or own level + 300 cm), cut 120 cm, bottom 0, depth = bottom. A wall at least 2 m high is cut where it crosses the cut plane, and a plan region's adjusted range is 122 cm (our rules). Our scale-to-detail rule: 1:200 and smaller coarse, 1:50–1:199 medium, larger fine (our rule). |

## 13. Sections, elevations, callouts, drafting views (K10.b–K10.d)

| | |
|---|---|
| The tool | View kinds `section` (subtype building / wall / detail), `elevation` (exterior / interior; four made with a new project, our placement around the model), `callout` (detail / view; `parent`), reference callouts as markers in the parent pointing to a detail or drafting view, `drafting` (name + scale, no model). Far clip: clip without a line, clip with a line, or no clip, with a far clip offset. Markers (section line, elevation arrow, callout box) are drawn in the other views where the view is seen, in our own graphic style. |

## 14. 3D views, section box, cameras (K10.e, K10.f)

| | |
|---|---|
| The tool | `3d` views (orthographic or camera), `box3d` section box set by its two corners in the view's properties (no drag handles: our limit), `camera = {eye, target, persp}` (persp off: parallel projection); camera placed by two clicks in a plan at the level + 160 cm (our rule). Names "3B 1"/"3D 1" (our words). |

## 15. Crop region and annotation crop (K10.g)

| | |
|---|---|
| The tool | `crop = {on, visible, annotation, box, pad}` as in p2a-spec §2.1. The model crop cuts model and detail elements at its boundary; the annotation crop removes an annotation that touches it; annotations of hidden or cropped model elements are not shown. The annotation crop is off by default in primary views and on in dependent and callout views; perspective views have none. |

## 16. Duplicating views (K10.h)

| | |
|---|---|
| The tool | `duplicateView(p, id, "plain" | "detailing" | "dependent")`. Our rules: a dependent keeps only its own name and crop; every other property and every annotation is the primary's (an annotation added in a dependent belongs to the primary); no dependent of a dependent. |

## 17. View display: visibility/graphics, hide/isolate, reveal, templates, underlay (K11.a, K11.b)

| | |
|---|---|
| The tool | Category and element overrides (visible, halftone, projection line colour/weight/pattern, cut line, surface colour, transparency, category detail level) with the precedence element > category > defaults (no filters, phases or linework tool). Permanent hide = an override `visible: false`. Temporary hide/isolate and temporary view properties are session state (never saved), shown by a frame in our own accent colour. Reveal: hidden elements shown in colour, the rest in halftone. Templates: apply / assign / create from view / Include per property, controlled properties read-only in the view; our template property set: scale, detail level, display model, visual style, view range, underlay orientation, far clipping, category overrides (model and annotation), no element overrides. Visual styles in 2D views: wireframe, hidden line (default), shaded, consistent colours; in 3D the same four. Coarse: layered elements as one solid-filled outline; medium and fine: layers (our rule). Underlay: base level, top level (one above by default), Look Down / Look Up, drawn in halftone. |

## 18. Text (K13)

| | |
|---|---|
| The tool | `text` annotation elements (system family "Text", types with font, size in mm on paper, bold, italic, underline, width factor, background opaque/transparent, border, leader arrowhead, colour); instance: text, at, width (0 = no wrap), rotation, keep readable, horizontal and vertical alignment, leaders (none / one / two segments; curved left out). `modeltext` model elements on a level (type font/size/depth, instance text, rotation), drawn in plans and 3D. Font choice is generic (sans-serif, serif, monospace); the PDF writes every font as the one embedded sans (our limit, said in the UI). |

## 19. Tags (K14)

| | |
|---|---|
| The tool | `tag` annotation elements: `host` element, head position, orientation, leader (attached / free end). Tag families are loadable (library: door, window, room, wall, column, component); a new project loads door, window and room tags (our rule); a category without a loaded tag family cannot be tagged. The tag's type names the parameters it shows (door tag: Mark; window tag: Mark; room tag: name + number, area optional). Editing the tag's text writes the host's parameter (`setParam`, or `setTypeParam` after a confirmation naming the count, our rule). Door marks: duplicate is a warning, the next door gets the next unused number. Room marks keep P1's rule (numbers unique, behaviour-map §4). A room tag is placed by clicking in the room; the P1 room label becomes a room tag element on migration. |

## 20. Dimensions (K15)

| | |
|---|---|
| The tool | `dimension` annotation elements: kinds aligned, linear (horizontal/vertical of the view), angular, radial, diameter (arc length left out); references to wall faces, wall centre and core faces, grid lines, levels (in sections/elevations), detail lines, element points; segment values computed; a segment's value is typed with one referenced element selected and that element moves (unlocked only). Lock per segment and EQ per string, kept by a small propagation solver (p2a-spec §5.3). Witness lines: add, delete, move to another reference. Dimension types (tick: arrow / slash / dot, line weight, extension, text size, font, units digits). Deleting a dimension that carries a lock or EQ asks to remove the constraint (our rule: no hidden constraints). |

## 21. Schedules (K16)

| | |
|---|---|
| The tool | `project.schedules` (p2a-spec §2.4): category, fields (built-in instance and type parameters, Family, Type, Family and Type, Level, Count), up to 8 filters (all must hold, case sensitive; our operators: equals, does not equal, greater than, less than, contains, begins with), up to 4 sort levels with header / footer / blank line, itemize, grand totals. Cells of writable parameters are edited in place and write the element (instance) or the type (type, with the count), read-only ones are greyed. Export: tab-delimited TXT with double quotes (and CSV), "one row" header. |

## 22. Detailing (K17)

| | |
|---|---|
| The tool | `detailline` (line styles as types: thin, medium, wide, dashed), `region` (filled region types: pattern solid / diagonal / cross / dots / none, masking yes/no, line weight, colour; closed loops; area read-only, not schedulable), `masking` (a region family that draws white with no pattern), `detail` (detail components: loadable 2D families from our library, point-based or line-based, drawn in model size), `insulation` (a path with width and bulge ratio). All view-owned (annotation elements, §2.3 of the spec). |

## 23. Modify tools (K08.b–K08.h)

| | |
|---|---|
| The tool | `app/modify.js` (p2a-spec §6): trim/extend (corner, single, multiple; the clicked part kept; box selection side rule) on linear elements (walls, separation lines, grids, detail lines, sketched railings); align (reference first, then target; ends extend, centres move; Lock adds an alignment constraint); offset (graphical/numerical, copy, side by cursor, a chain of walls or lines); mirror (pick axis: a grid, wall line, separation or detail line; draw axis; Copy on by default, our rule); split (walls, separation and detail lines, sketched railings; gap 0.16–30.48 cm); arrays (linear and radial, Number = total including the original, our rule; Move To 2nd / Last; radial: centre clicked, angle typed; with Last a whole turn is shared by all members, an angle that stacks a copy is refused, our rules; no Group and Associate: copies are not grouped, our limit); scale (walls and detail/separation lines only; walls of one base level; pinned refused); pin / unpin (move, rotate, mirror, offset, align, trim, scale, drag refused; delete asks; columns with Moves with grids and level changes still move them, our rule); copy to the clipboard and paste aligned (selected levels, same place, current view, selected views, picked level in an elevation). |

## 24. What the lesson tasks export (P2a)

| | |
|---|---|
| The tool | Model changes (K08): the tool's IFC4 export, checked by the checker. Schedules (K16) and the door/room numbers of K14.d: the schedule's delimited text export, checked by the schedule checker (tab, comma, semicolon or space; quotes or none). Views and annotation (K10, K11, K13, K14.a–c, K15, K17): the PDF of the named views, with a self-check list. |

## 25. Sheets (K18)

| | |
|---|---|
| The tool | `project.sheets` (p2b-spec §2.1): number (unique: SHEET_NUMBER_TAKEN, our stricter rule), name, its sheet parameters (p2b-spec §2.1), inList (on by default), extra revisions; a new sheet takes a title block type or none. The sheet's Scale is computed: one scale "1 : n", several "Gösterildiği gibi / As indicated"; a scale override is a sheet parameter (our simplification of the type parameter). Number default: the last sheet's number with its trailing digits + 1, first "A101" (our rule). |

## 26. Title blocks and their information (K18.b)

| | |
|---|---|
| The tool | Title block families of our library (`titleblock.std`: types A0–A4 by paper size) with label fields bound to a sheet parameter or a project-information parameter; Project information (`project.info`) with its ten parameters (p2b-spec §2); a label is edited on the sheet (double click) or in the sheet's properties / the Project information dialog; project fields update every sheet (it is one value). No family editor: no custom fields (OUT). |

## 27. Views on sheets: placing, one sheet per view (K18.a)

| | |
|---|---|
| The tool | A viewport element per placed view (p2b-spec §2.3): VIEW_ON_SHEET refuses a second placement, with the sheet's number; schedules (the sheet list too) may be placed on many sheets; 3D and camera views cannot be placed in P2b (VIEW_KIND, OUT: no 2D drawing of a 3D view yet). Drag from the project tree onto the open sheet, or Place view (a list), then a click places it; drag moves it; Pin. Detail numbers 1, 2, … in placing order per sheet (our rule). |

## 28. Adjusting a view on a sheet: size, title, extension line (K18.a i–ii)

| | |
|---|---|
| The tool | Size: the crop box handles of a selected viewport are dragged on the sheet (they set the view's crop, turning it on), or the crop's width and height are typed in paper mm; the scale is the view's. Title: the view's `titleOnSheet` (empty: the view's name), edited in the viewport's properties or by double-clicking the title; the title is dragged; the extension line's end is dragged. Viewport types (system family "Viewport"): title standard / none, show title yes / no / multiple, extension line yes / no, line weight, colour, pattern. Our own view title layout (number, name, scale), no view title family editor (OUT). |

## 29. Activating a view on a sheet (K18.a iii)

| | |
|---|---|
| The tool | Activate view (the viewport's properties, the sheet strip, and a double click on the viewport: our default for the option) and Deactivate view (button, a double click outside the viewport, Esc: our addition). While active, the view's own tools work on it in place; the title block, the other viewports and the sheet's own elements are drawn halftone and cannot be picked. |

## 30. Sheet lists (plan row: sheet lists)

| | |
|---|---|
| The tool | A schedule of category "sheet" (schedule.js, p2b-spec §2.6): fields Sheet number, Sheet name, Drawn by, Checked by, Designed by, Approved by, Sheet issue date, Current revision, Current revision description, Current revision date (the last is ours), Scale; sheets with inList off are left out; export as P2a schedules. |

## 31. Revisions, clouds, tags, revision schedules (plan row: revisions)

| | |
|---|---|
| The tool | `project.revisions` in sequence order and `project.revisionSettings` {numbering by project / by sheet, arc length mm} (p2b-spec §2.5); revision clouds (annotation elements in 2D views and on sheets, loops sketched like regions, Space flips the arcs while drawing); revision tags (a tag family whose label is the revision number); the title block's revision table lists the revisions of clouds in its viewports and on the sheet plus those ticked in Revisions on sheet. |

## 32. Printing and PDF export of sheets (plan row: printing)

| | |
|---|---|
| The tool | `sheets/export.js` (p2b-spec §6): the chosen sheets (a list with check all / none; saved sheet sets in the project) as one PDF (a page each, its paper the title block's size, 1 mm on paper = 1 mm in the file: true scale) or one PDF per sheet in a zip, named `<number>-<name>.pdf` (our default rule); crop boundaries never printed; colour as on screen (no Black Lines option, OUT). |

## 33. What the P2b lesson task exports

| | |
|---|---|
| The tool | Lesson 14 (p2b-spec §9): the sheet list as delimited text (the schedule export, §21), read by the checker (sheet numbers and names, drawn by, current revision); the sheets as one combined PDF, read only for its page count and page sizes (sizes are warnings: PDF writers differ); the rest (a viewport's size, title and extension line, activation, a title block's project fields, clouds and tags) on a self-check list against the PDF. |

## 34. Rules settled on 2026-12-29

| | |
|---|---|
| IFC4, Pset_ prefix | https://standards.buildingsmart.org/IFC/RELEASE/IFC4/ADD2_TC1/HTML/schema/ifckernel/lexical/ifcpropertyset.htm: sets "not declared as part of the IFC specification shall have a Name value" "not including the "Pset_" prefix." (ifc-map.md §5 can drop its UNVERIFIED note). |
| IFC4, door hand | .../ifcsharedbldgelements/lexical/ifcdoortypeoperationenum.htm (same base): SINGLE_SWING_LEFT "The hinges are on the left side" "viewed in the direction of the positive y-axis." |
| Built in the tool (O-T) | true arc walls, joined walls following a moved or dragged wall with Shift and Disjoin, Trim/Extend multiple by a box, witness line cycling and dragging, dimension text drag and reset, section box face controls, several top hosts, redundant rooms, Duplicate giving the new type: sources and our rules in p2b-spec.md §16. |

## 35. Sheet states and the journal (lesson 17)

| | |
|---|---|
| The tool | `sheets/states.js`: each sheet carries an information container state, work in progress (a new sheet, nothing stored), shared or published (`sheet.state`), and the project a journal (`project.journal`, oldest first: seq, sheet id, the sheet's number and name at that moment, from, to, date YYYY-MM-DD, note). Moves: work in progress → shared; shared → work in progress or published; published → work in progress. Work in progress never goes straight to published. Each move needs a real date and a note (at most 200 characters) and writes one entry; nothing in the tool edits or removes an entry, and an entry stays when its sheet is deleted (undo takes back a whole step, its entry included). The state is a label: the sheet stays editable in every state; the fixed copy is the PDF downloaded at that moment. UI: the sheet's properties (Information container state, State and journal…) and the Sheet states dialog (All › Sheets and revisions; the search finds WIP, CDE, archive). Both parts are optional in a version-3 file (project-file.js validates them). |
| Where the idea comes from | ISO 19650's common data environment as the UK's official guidance describes it (work in progress, shared, published, archive as a journal; a container may go round work in progress and shared several times). Our rules are a one-person simplification: no roles, approvals, status codes or naming (the guidance takes those from the UK national annex). Lesson 17 says so; its sources are kept outside the repository. |
