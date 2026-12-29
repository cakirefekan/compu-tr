# Behaviour map: the kernel's concepts and the BIM program they prepare for

Learning material, not interface text. This file names BimApp (Vendor) descriptively, so that a student knows
where a concept of this tool is found in BimApp. The tool itself (bim/public) never uses these names
(bim/tests/brand.test.mjs, see p1-spec.md).

Rules for this file:

- Every statement about BimApp comes from an Vendor help page that was opened on **2026-12-28** (BimApp 2026 help,
  help.vendor.com/cloudhelp/2026/ENU/...). Each row has the URL and a short quote (under 15 words). The rest of
  each row is our own wording.
- What could not be confirmed on a primary page is marked **UNVERIFIED** and the kernel does not depend on it.
- "Ours" says what the kernel does. Where ours is a subset, that is said.
- Help pages change between releases. Before a lesson quotes a row, re-open the URL.
- A verification pass on **2026-12-29** re-searched every UNVERIFIED item (at least two search angles each); rows it
  changed say "(2026-12-29)". The full table, with what each result means for the lessons and the tool, is
  `docs/verify-2026-12-29.md`.

## 1. Category, family, type, instance

| | |
|---|---|
| BimApp | Every element comes from a family; a type is a variation of a family; an instance is one placed element. Categories classify families. |
| Source | https://example.invalid/removed-link ("Families - Essential Skill"): "All of the elements you use in BimApp are families." |
| Ours | `Category › Family › Type › Instance` in `app/model.js`. Every element (also levels and grids) has a family and a type. Categories are fixed in code (wall, floor, roof, ceiling, door, window, column, component, stair, ramp, railing, room, opening, level, grid, separation). |

### System, loadable, in-place families

| | |
|---|---|
| BimApp | System families are built in and not loaded from files; loadable families come from RFA files; in-place families are one-off elements. |
| Source | https://example.invalid/removed-link ("About the Different Kinds of Families"): "System families are predefined in BimApp." |
| Ours | `family.kind: "system" | "loadable"`. System families (wall, floor, roof, ceiling, stair, ramp, railing, level, grid, room, opening, separation) exist in every project and cannot be deleted; their types can be duplicated. Loadable families (door, window, column, component) come from the tool's own library (`app/library.js`, JSON, not RFA) and are loaded into a project. **In-place families are not built**; the lesson explains them. |
| Not claimed | Whether system families themselves can be created or copied: the page above does not say it explicitly; we do not state it in lessons until a page does. |

## 2. Type parameters and instance parameters

| | |
|---|---|
| BimApp | Type properties apply to all instances of a type; instance properties to one placed element. |
| Source | Same page as §1 (GUID-7AEC5D66...): "Changes made to instance properties affect only that instance of the family." |
| Ours | Every parameter definition has `scope: "type" | "instance"`. Type values live on the type object, instance values on the instance. The properties panel shows the two in separate, labelled blocks; the type block has an "Edit type" button that opens the type editor. |

### Editing a type changes every instance of it

| | |
|---|---|
| BimApp | Changing a type property changes every instance made from that type. |
| Source | Same page (GUID-7AEC5D66...): "Changes made to type properties affect all instances of the family created from that type." |
| Ours | `setTypeParam(project, typeId, name, value)` re-evaluates all instances of the type (`instancesOf(typeId)`), and their geometry is rebuilt. The type editor shows "N instances will change" before saving. A test edits a wall type's layer and checks every wall of that type. |

### Duplicating a type

| | |
|---|---|
| BimApp | A new type is made from an existing one: select an element, Edit Type, Duplicate, enter a name. A new type exists only in its project. |
| Source | https://example.invalid/removed-link ("Create a New Family Type in a Project"): "In the Type Properties dialog, click Duplicate." |
| Ours | `duplicateType(project, typeId, name)` copies all type values (layers included) under a new, unique name in the same family and returns the new type. The selected element is **not** switched to the new type automatically (our rule; the type editor asks). BimApp (2026-12-29, https://example.invalid/removed-link): "the new type is assigned to the selected element." The tool differs here (verify-2026-12-29.md U41). Rename: `renameType`; names unique within a family. |

## 3. Formulas

| | |
|---|---|
| BimApp | Formula functions and operators listed by Vendor: `+ - * / ^`, `log`, `ln`, `sqrt`, `abs`, `sin cos tan asin acos atan`, `exp(x)`, `pi`, `round(x)`, `roundup(x)`, `rounddown(x)`. Parameter names are case sensitive. |
| Source | https://example.invalid/removed-link ("Valid Formula Syntax and Abbreviations"): "Parameter names in formulas are case sensitive." Rounding: "The round function returns a value rounded to the nearest whole number." Examples on that page: round(3.5) = 4, round(-3.7) = -4, roundup(3.1) = 4, rounddown(3.7) = 3. |
| BimApp, conditions | `IF(<condition>, <result-if-true>, <result-if-false>)`; comparisons `<`, `>`, `=`; Boolean `AND`, `OR`, `NOT`; `<=` and `>=` are not implemented (use `NOT(a>b)`); a yes/no parameter can take a bare condition such as `Length > 40`. |
| Source | https://example.invalid/removed-link ("Use Conditional Statements in Formulas"): "Currently, <= and >= are not implemented." |
| Ours | `app/formula.js`, a subset of the above: `+ - * / ^`, unary minus, parentheses, `sqrt abs sin cos tan asin acos atan round roundup rounddown pi`, `if(c, a, b)`, `and or not`, comparisons `< > =`. **Left out in P1:** `log`, `ln`, `exp` (rarely needed in architectural families; easy to add later). Like BimApp, `<=` and `>=` are rejected with a message that suggests `not(a > b)`. Names are case sensitive. Names with spaces are written as they are (`Rough Width * 2`); the tokenizer matches the longest known parameter name first. Function names are accepted in any case (whether BimApp accepts other cases stays UNVERIFIED after 2026-12-29: https://example.invalid/removed-link says only "Parameter names in formulas are case sensitive."; it lists the functions in lower case, including log, ln and exp(x); the lesson writes them in lower case). |
| Not claimed | Behaviour of `round` on negative halves beyond the two examples, trig angle units in BimApp UI, text results: we do not teach them. Ours: trig functions take and give angles in degrees (our choice, said in the UI help). |

### Units in formulas

| | |
|---|---|
| BimApp | Formulas are checked by physical dimension, not by the unit used: addition needs the same unit type on both sides; a product's unit is the product of the inputs' units; `sin()` takes an angle and gives a plain number; `if()` needs a Boolean first argument and the same type for both results. A bare number gets a unit guessed by BimApp; Vendor advises writing a unit on every constant. |
| Source | https://example.invalid/removed-link ("Troubleshooting: Formulas for Dimensions", title re-checked 2026-12-28): "For addition, both inputs and the result must have the same numerical unit type." Advice: "The best practice is to specify units for each constant in the formula." |
| Ours | Dimensional analysis on `{L: exponent}` (length powers: number 0, length 1, area 2, volume 3) plus angle and Boolean kinds. Same rules as above. A constant may carry a unit (`90 cm`, `2.4 m`, `30°`; the decimal separator in formulas is a point). **Unlike BimApp, we do not guess**: a bare number is a plain number, and `Width + 10` is an error ("add a unit: 10 cm"). This is stricter than the program and is said so in the lesson, so that students write units, which is Vendor own advice. The result must match the parameter's kind (length into length, etc.). |

### Project units (display)

| | |
|---|---|
| BimApp | Project Units set how quantities are displayed, on screen and in print. |
| Source | https://example.invalid/removed-link ("Project Units"): "You can specify the display format of various quantities in a project." |
| Ours | Stored values are centimetres (core/units.js convention), square metres and cubic metres are derived. `project.units = {length: "m" | "cm" | "mm", digits}` changes only display and input parsing (core/units.js `show`, `parseLength`). |

## 4. Levels and level-based constraints

### Levels

| | |
|---|---|
| BimApp | A level has a name and an elevation; levels are added in a section or elevation view; "Make Plan View" is on by default, and a level made without it is a non-story (reference) level that can still be a base or top constraint. A Building Story flag marks functional storeys. |
| Sources | https://example.invalid/removed-link ("Add Levels"): "considered to be a non-story level or a reference level". https://example.invalid/removed-link ("Level Instance Properties"): Elevation is "The vertical height of the level." |
| Ours | `level` element: `Name`, `Elevation` (instance), `Building Story` (yes/no), `makePlan` (whether it gets a plan in the plan-view list). Levels are added and edited in the level manager ("Levels and grids"; P1 has no level list in the 3D view, and editing a level in a section or elevation view arrives with those views in P2). Changing an elevation moves everything constrained to it. Deleting a level that constrains elements is refused with the list of elements (our rule). BimApp (2026-12-29, https://example.invalid/removed-link "About Deleting Levels"): "BimApp also deletes associated views and model elements that are hosted by the level"; "A warning message displays so you can see the full list of items"; "You can cancel the deletion request if needed." The tool differs (verify-2026-12-29.md U40). |

### Wall base and top

| | |
|---|---|
| BimApp | Wall instance parameters: Base Constraint (a level), Base Offset (only with a level), Top Constraint (a level, or unconnected, in which case Unconnected Height gives the height), Top Offset (only with a top level). |
| Source | https://example.invalid/removed-link ("Wall Instance Properties"): Top Offset "is enabled only when the Top Constraint is set to a level." Unconnected Height: "measured upwards from its base." |
| Ours | Same four parameters plus `Unconnected Height`. `Top Constraint = null` means unconnected. Bottom z = base level elevation + Base Offset; top z = top level elevation + Top Offset, or bottom + Unconnected Height. Unconnected Height is read-only (computed) when a top level is set; Top Offset is disabled when it is not. |

### Wall attached to a floor or roof

| | |
|---|---|
| BimApp | Read-only wall flags say whether the top is attached (to a roof or ceiling) or the base is attached (to a floor). |
| Source | Same page (GUID-ED2045E5...): "Indicates whether the wall top is attached to another model component" |
| Ours | `attachTop(wallId, hostId)` / `attachBase`. An attached top follows the lower face of the host along the wall (sampled at the wall's ends and at the host's ridge/valley crossings), so a wall under a sloped roof gets a sloped top. `Top Is Attached` and `Base Is Attached` are read-only. Detach returns to the level constraints. Ours takes one host per end. BimApp (2026-12-29, https://example.invalid/removed-link "Attach Walls to Other Elements"): "Select the elements to which the wall will attach." (several); "only the overlapped part will attach to the floor."; Detach All. The tool differs (U49). How BimApp shapes a top under several hosts stays UNVERIFIED. |

### Wall location line

| | |
|---|---|
| BimApp | Six location lines: Wall Centerline (default), Core Centerline, Finish Face: Exterior/Interior, Core Face: Exterior/Interior. The wall flips about its location line; the location line stays when the type changes. |
| Source | https://example.invalid/removed-link ("About the Wall Location Line"): "the location line is the axis around which the wall flips." |
| Ours | `Location Line` instance parameter with the same six values (our own words in the UI: wall centre, core centre, outer finish face, inner finish face, outer core face, inner core face). The drawn line is the location line; layer offsets are computed from it. Flip mirrors the layers about it. Changing the type keeps the line where it is. |

### Floors, ceilings, roofs, rooms, stairs (level and offset)

| Element | BimApp (source, quote) | Ours |
|---|---|---|
| Floor | https://example.invalid/removed-link "Specifies the elevation of the top of the floor relative to the Level parameter." Area, Volume, Perimeter are read-only. | `Level`, `Height Offset From Level` (top face), `Room Bounding`; `Area`, `Volume`, `Perimeter` read-only; thickness from the type's layers. |
| Ceiling | https://example.invalid/removed-link "Specifies the distance this instance is offset relative to the specified level." | `Level`, `Height Offset From Level`, `Room Bounding`, `Area`, `Perimeter`. Automatic placement: the closed wall loop around a clicked point. Ours: offset = lower face (what a reflected plan shows). 2026-12-29: https://example.invalid/removed-link ("About Sloped Surfaces"): "For roofs, ceilings, and soffits, slope-related properties are measured from the bottom face." Its Height Offset example is a roof's; for a ceiling's own offset the face stays UNVERIFIED (the checker keeps a warning). |
| Roof (footprint) | Boundary lines: https://example.invalid/removed-link "For footprint roofs, specifies a roof line to be a slope-defining line." Overhang "Available only when picking walls." Instance Slope: https://example.invalid/removed-link "without the need to edit the sketch." | Footprint sketch; each edge has `Defines Slope`, `Slope` (angle), `Overhang` (when made by picking walls), and the roof has `Base Level`, `Base Offset From Level`; `Extend into wall (to core)` on the pick-walls tool (ours: "from walls" mode of the floor and roof tools, a check box). Changing the roof's Slope sets it on every slope-defining edge. After placing, each edge's defines-slope, slope and overhang are set one by one (`setRoofEdge`, the Shape block), so gable and shed roofs are made from a footprint; the corners are edited there too (`reshape`). Our own rule: a slope lies in [0°, 90°). |
| Room | https://example.invalid/removed-link Limit Offset: "measuring from the Upper Limit level." Number: "This value must be unique for each room in a project." | `Level` (read-only), `Upper Limit`, `Limit Offset`, `Base Offset`, `Name`, `Number` (unique), `Area`, `Perimeter`, `Unbounded Height`, `Volume` read-only. |
| Stair | https://example.invalid/removed-link Desired Number of Risers: "calculated based on the height between levels." | `Base Level`, `Base Offset`, `Top Level`, `Top Offset`, `Desired Number of Risers`, `Actual Riser Height` (read-only = height / risers), `Actual Tread Depth`, `Width`. Type: `Maximum Riser Height`, `Minimum Tread Depth`; a warning when the actual riser exceeds the maximum. BimApp names (2026-12-29, https://example.invalid/removed-link "Stair Component Type Properties", Calculation Rules): Maximum Riser Height "Specifies the maximum height of each riser on the stair element."; Minimum Tread Depth "Sets the minimum tread width along the center path" (common runs). Our UI uses its own words. |
| Ramp | Type: https://example.invalid/removed-link "Sets the value for the run (x) to define the maximum slope for the ramp." Also Maximum Incline Length (rise before a landing is required). | Straight run between base and top level; type `Max Slope (1/x)`, `Maximum Incline Length`, `Thickness`; error when the run is too short for the slope. |
| Railing | Type: https://example.invalid/removed-link Railing Height: "The height of the top-most rail in the railing system." | Path (polyline) on a level, or hosted on a stair/ramp side following its slope; type `Railing Height`, `Baluster Spacing`, `Rail Diameter`. Balusters as simple posts. |
| Window/door | https://example.invalid/removed-link Sill Height: "in relation to the level on which this instance is placed." | `Level` (the host wall's base level), `Sill Height`, `Head Height` (read-only = Sill Height + Height; whether it is editable in BimApp families varies and is UNVERIFIED for the general case). |

## 5. Hosted elements cut their host

| | |
|---|---|
| BimApp | Doors are hosted by walls; placing one cuts an opening automatically; a door can be moved along its wall, flipped, or moved to another wall with Pick New Host. |
| Source | https://example.invalid/removed-link ("Doors"): "An opening is automatically cut into the wall to accommodate the door." |
| Ours | Doors, windows and wall openings have `host` (a wall id) and a position along the wall's location line. The host's geometry is built with the hosted elements' cut boxes subtracted (in the kernel, as a 2D cut of the wall's elevation profile, so no boolean engine is needed for straight walls). Moving or deleting the wall moves or deletes its hosted elements (BimApp: still UNVERIFIED on a help page after 2026-12-29: two searches found only Pick New Host and the level-deletion page; an Vendor Learn video says so, which is not a help page, so the lesson does not quote it). `Flip facing`, `Flip hand`, `pickNewHost(id, wallId)`. Shafts (`opening` with kind `shaft`) cut floors, ceilings and roofs between their base and top levels. |

## 6. Room-bounding elements

| | |
|---|---|
| BimApp | Walls, roofs, floors and ceilings are room-bounding by default, as are architectural columns and room separation lines; the Room Bounding parameter turns this on or off per element; non-bounding elements are ignored in area and volume. |
| Source | https://example.invalid/removed-link ("About Room-Bounding Elements"). Wall Room Bounding (GUID-ED2045E5... above): "If selected, the wall is part of a room boundary." |
| Ours | `Room Bounding` yes/no instance parameter, default yes, on wall, floor, ceiling, roof, column. Room separation lines always bound. A room is placed by a point; its boundary is the smallest closed loop around that point in the plan graph made of the bounding walls' faces (the finish face facing the room. BimApp default is the same: https://example.invalid/removed-link ("Change the Room Area Boundary Location"): "By default, BimApp computes the room area using the wall finish as the boundary." Its other options are At wall center, At wall core layer and At wall core center; ours has only the finish face), columns' outlines and separation lines on the room's level. Rooms recompute when a bounding element changes. A room whose loop opens becomes "not enclosed" and keeps its point. Two rooms in one enclosed region each carry a warning (our own rule). The automatic ceiling uses the same finder without separation lines (BimApp Create a Ceiling: "It ignores room separator lines.", https://example.invalid/removed-link). |

## 7. Wall layers, core, function

| | |
|---|---|
| BimApp | A compound wall is made of layers, one row each, constant thickness, full height. Layers between the core boundaries form the core. A layer has function, material, thickness; membrane layers have zero thickness. Core layers must be thicker than zero; layer function priorities may not rise from the core boundary to the finish face. |
| Sources | https://example.invalid/removed-link ("About Compound Walls"): "It has a constant thickness and extends the height of the wall." https://example.invalid/removed-link (layer rules): "You cannot apply a thickness to a membrane layer." Also: "A layer in the core must have a thickness greater than 0." |
| Layer functions | Structure, Substrate, Thermal/Air Layer, Finish 1, Finish 2, Membrane Layer. Source (the list as given for building pads, the same compound-structure editor): https://example.invalid/removed-link "Membrane Layer. A membrane of zero thickness that prevents water vapor penetration." The 2026 copy of that page was not found (404). 2026-12-29: the list is on a 2026 page after all, https://example.invalid/removed-link ("About Applying a Function and a Priority to a Layer"): Structure "Layer that supports the remainder of the wall, floor, or roof.", Substrate, Thermal/Air Layer, Membrane Layer, Finish 1, Finish 2. New in 2026 (https://example.invalid/removed-link What's New): "The layer function and layer priority are no longer defined in a single setting." The 2026 layer-rules page (https://example.invalid/removed-link) gives the ordering rule: "Layer function priorities cannot ascend from the core boundary to the finish face." It does not list the functions, so the list stays sourced from the 2022 page. The numeric priorities [1]..[5] commonly printed next to the names are **UNVERIFIED** on a 2026 help page (still, 2026-12-29); the kernel uses only the order of the list and ties priority to function, which is the pre-2026 behaviour (U45). |
| Ours | Type parameter `layers: [{function, material, thickness, core: bool}]`, from exterior to interior; core layers contiguous. Validation (errors, the type cannot be saved): core not empty, core layers thicker than zero, membrane thickness exactly zero, other layers at least 0.4 cm (BimApp: "Non-membrane layers cannot have a thickness smaller than" 4 mm, same page), function order not rising from core to each finish face (order: structure, substrate, thermal/air, finish 1, finish 2; membrane ignored). Total thickness is a read-only type value (`Width`). Floors, roofs and ceilings use the same layer list (no location line; floors measure down from the top face). |
| Not built | Regions, variable layers, wrapping at inserts and ends, layer priorities in joins, stacked walls. |

## 8. Modify tools in P1

| | |
|---|---|
| BimApp | Move, copy, rotate are CERTU objective 1.8.a (objectives.json). |
| Source | https://example.invalid/removed-link ("Rotate Elements"): "Specify the angle of rotation, and press Enter." (the direction of a typed angle is not on the page). https://example.invalid/removed-link ("Architectural Column Instance Properties"), Moves With Grids: "Columns move when grid lines are moved." |
| Ours | `move`, `copy`, `rotate` on a selection; hosted elements follow their hosts; copies keep the type and get new marks/numbers. Rotate: a clicked direction (5° steps from the east) or a typed angle + Enter, counter-clockwise (our rule). Columns with **Moves with grids** (instance yes/no, default yes, our choice) follow the grids they stand on when a move, rotate or reshape changes them: on a crossing, to the new crossing; on one grid, the same place along it; columns moved by the same edit stay where it put them. Other modify tools are out of P1. |

## 9. Grids

| | |
|---|---|
| BimApp | Grid lines are datums; when you add grid lines, BimApp numbers each one automatically; changing the first name to a letter makes the next ones follow the pattern; bubbles can be shown or hidden at either end. |
| Source | https://example.invalid/removed-link ("Video: Add Grid Lines"): "BimApp automatically numbers each line." |
| Ours | `grid` element: straight line in plan, `Name` (unique), bubble at start/end flags. Next name = increment of the last placed name (1 → 2, A → B, A1 → A2). Grids show on all levels (3D: vertical planes from the lowest to the highest level). |

## 10. Draw tools, keys and dragging (p1b, objective 1.3.d and the editing of placed shapes)

Pages opened on 2026-12-28 for this section (BimApp 2026 help unless said otherwise).

| | |
|---|---|
| Objective | CertBody CERTU objectives PDF (©2022, objectives.json `source`), 1.3.d: "Line, rectangle, start-end-radius arc, pick lines, pick walls"; "Escape, Shift, Alt, Tab, and PageUp". 1.6.b: "Sketch a run or boundary". 1.7.a: "Place a room with or without a tag". |
| Arc | https://example.invalid/removed-link ("Sketch a Start-End-Radius Arc"): start point, then "Move the cursor and click to specify the length of the chord.", then "Move the cursor and click to define the arc." |
| Shift | https://example.invalid/removed-link ("Snaps Dialog"), Shift key: "Forces horizontal and vertical constraints." https://example.invalid/removed-link ("About Sketching Elements"): "You can use constraints while you are sketching by pressing Shift as you draw." |
| Tab | https://example.invalid/removed-link ("About Reserved Keys"), Tab: "Advance through options or the selection of nearby or connected elements." Snaps Dialog, Tab key: "Cycles through the available snap options." About Sketching Elements: "You can use Tab to toggle to available chains." https://example.invalid/removed-link ("Select Chains of Walls and Lines"): "Highlight any one of the elements in the chain." then "Press Tab." |
| Esc, Spacebar | About Reserved Keys, Esc: "Cancel placement of an element. Deselects a selected element." and "(Pressing Esc twice cancels an editor or tool.)"; Spacebar: "Flip a selected element, changing its orientation." |
| Alt, PageUp | **UNVERIFIED** (re-searched 2026-12-29: Alt and Page Up with sketch, drag, snap and selection; nothing). About Reserved Keys lists Alt only in Alt+F4 and Alt+Backspace and has no PageUp; the Snaps Dialog and About Sketching Elements name neither; a search of help.vendor.com found no BimApp page saying what Alt or PageUp do while sketching. The only 2026 meaning of Alt found: https://example.invalid/removed-link ("Keytips") "To display keytips, press Alt." (the ribbon, not sketching). The tool gives them no job; its Keys dialog says so. A lesson must not teach them until a primary page is found. |
| Dragging | https://example.invalid/removed-link ("Move Elements by Dragging"): "click and drag a selected element to a new location". Joined walls (2026-12-29, same page): "movement is constrained" perpendicular to the wall "to keep the joined end from extending or shrinking."; "To remove this constraint, press and hold Shift while dragging the element." https://example.invalid/removed-link ("Move End-joined Elements"): "move elements that share a common end join simultaneously without breaking the join."; "Unselected elements that are part of a join detach from the join" https://example.invalid/removed-link (Move): "Click Disjoin to break the association between the selection and other elements before moving." Which snaps apply while dragging stays **UNVERIFIED**. |
| Ours | **Arc**: the "Arc" box in the wall (line), polygon and railing (line) sketches makes the next piece an arc: its end, then a point it passes through, or a typed radius + Enter (the shorter arc, bulging toward the cursor). In floor, ceiling, roof and railing sketches the arc is kept as straight pieces of at most 15° (boundaries and paths get the points); a wall drawn so is, since O-T, one wall on a true arc (p2b-spec.md §16; older files keep their chains until "Make one arc wall"). **Pick lines** (floor, ceiling, roof, shaft): grid lines, wall location lines, separation lines and slab/roof edges, picked in order; line i meets line i+1 (trimmed or extended), Finish closes. **Shift** held: horizontal or vertical from the last point (drawing) or from the neighbouring point (dragging). **Tab**: on a wall in Select, highlights its chain of walls joined end to end (a click selects it all); in From walls it switches between the closed chain and one wall; while drawing it steps through the snap points within reach (Shift+Tab back). **Esc**: drops the arc or the sketch, a second Esc leaves the tool; in Select clears the selection. **Space**: a tap flips the selected wall, or a door's or window's facing; held with a drag it pans. **Dragging** in the plan: the selected element's handles (wall, stair, ramp, separation and grid ends; floor, ceiling, shaft and roof corners; sketched railing points; column, component and room points); a circle in a segment's middle adds a point. Snaps: other elements' points on the plan, grid ends and crossings, a point on a grid line, 5 cm steps. **Ramp by boundary**: start edge (two corners: the width), then the far edge (a rectangular boundary only; how BimApp Boundary and Riser lines are drawn step by step stays UNVERIFIED after 2026-12-29: A/GUID-3CCCB8E9 says only "sketch the run of the ramp using the Boundary and Riser tools.", Edit a Ramp (A/GUID-D22E5DDE) only Edit Sketch). **Room tag**: "Tag on placement" box and a `Tag` yes/no instance parameter that shows or hides the plan label (BimApp places a tag element; lesson 01's source A21 lists *Tag on Placement* on the Options Bar). |

---

# P2a: views, view display, annotation, schedules, modify tools

Pages below were opened on **2026-12-28** for P2a (BimApp 2026 help). Same rules as above: one URL and one short quote
per claim, our own wording elsewhere, **UNVERIFIED** where no primary page said it. "Ours" points to
`docs/p2a-spec.md`, which is the spec the engineers build from; where the spec makes a choice a page does not
make, it says "our rule". The objective wording is from the CertBody CERTU PDF (objectives.json `source`, ©2022), re-read
on 2026-12-28: 1.8.b–1.8.h, 2.2.a–2.2.h, 2.3.a–2.3.c, 3.1.a–3.1.e, 3.2.a–3.2.d, 3.3.a–3.3.d, 3.4.a–3.4.c and 3.5 with
the sub-items listed in objectives.json.

To keep rows readable, these prefixes stand for the 2026 help folders (each row's link is prefix + file name):

    D/ = https://example.invalid/removed-link
    C/ = https://example.invalid/removed-link
    M/ = https://example.invalid/removed-link
    A/ = https://example.invalid/removed-link

## 11. Views and their properties (2.2, 2.3.a)

| | |
|---|---|
| BimApp | A view has instance properties shown in the Properties palette: View Scale, Scale Value, Display Model, Detail Level, Visibility/Graphics Overrides, Visual Style, Underlay (Range: Base Level, Range: Top Level, Underlay Orientation), View Range, View Template, Crop View, Crop Region Visible, Annotation Crop, Associated Level (read-only), Title on Sheet. |
| Source | D/GUID-8BEBCEF0-CE2C-4635-8C7C-9D03503C0B79.htm ("View Properties"): View Scale "Changes the scale of the view as it appears on the drawing sheet." Detail Level: "Applies a detail level setting to the view scale: coarse, medium, or fine." Associated Level: "The level associated with the plan view." |
| BimApp, scale | Each view has its own scale; a custom scale belongs to its view only. D/GUID-D5DCF485-C943-4F01-93FB-1E6CA88050A7.htm ("Assign a View Scale"): "The view scale is the proportional system used to represent objects in a drawing." and "Custom view scales cannot be applied to other views in the project." |
| Not claimed | The page does not say "a view is an element"; lessons say "a view has its own properties", which the page shows. Title on Sheet is P2b (sheets). |
| Ours | `View` objects in `project.views` (p2a-spec §2.1) with the same set of properties (our words in the UI). Properties of the active view show in the right panel when nothing is selected (our layout). |

## 12. Plan views and the view range (2.2.a, 2.3.c)

| | |
|---|---|
| BimApp | Plan views: Floor Plan, Reflected Ceiling Plan, Structural Plan, made for chosen levels; "Do not duplicate existing views" can be cleared to make another plan of a level. |
| Source | D/GUID-3FE4DAED-82D8-4C56-A017-737BDA740E50.htm ("Create a Plan View"): the steps begin "In the New Plan dialog:" (options listed above read on the page). |
| BimApp, view range | Top, Cut Plane and Bottom form the primary range; View Depth is an extra plane, by default equal to Bottom. Cut elements use the category's cut line weight; elements below the cut and above Bottom use projection line weight; elements in the view depth use the Beyond line style. |
| Source | D/GUID-58711292-AB78-4C8F-BAA1-0855DDB518BF.htm ("About the View Range"): "The horizontal planes that define the view range are Top, Cut Plane, and Bottom." "By default, the view depth coincides with the bottom clip plane." "These elements are drawn using the cut line weight of the element category." "drawn using the <Beyond> line style regardless of the element's category." |
| BimApp, exceptions | Walls under 2 m are not cut; floors, stairs and ramps outside the range use a range 1.22 m below Bottom. "Walls shorter than 6 feet (or 2 meters) are not cut" Adjusted range: "4 feet (about 1.22 meters) below the bottom of the primary range." (same page) |
| BimApp, ceiling plans | "A reflected ceiling plan's view direction is up from the cut plane." "View depth is established in the up direction from the cut plane." (same page) |
| BimApp, new level (2026-12-29) | M/GUID-54EDD889-9AEA-40B5-BD60-FC2F860DF95D.htm ("Add Levels"): "Make Plan View is enabled by default."; each level "has an associated floor plan view and a reflected ceiling plan view."; Plan View Types limits which are made; "BimApp assigns the label (for example, Level 1)". |
| UNVERIFIED | The default offsets of a new plan's view range (still, 2026-12-29: D/GUID-58711292-AB78-4C8F-BAA1-0855DDB518BF.htm gives only "By default, the view depth coincides with the bottom clip plane."), and the scale-to-detail-level table (still: C/GUID-0BB861D5-27CB-4276-93AE-F2E949B0D466.htm, C/GUID-229C4AE8-9C31-422A-97B7-943607C55D1A.htm and C/GUID-0A0C92EC-DC99-4E25-B089-605772148718.htm "Set Detail Level Scale Values" name the table and its Default button, no values). Not taught. |
| Ours | `range = {top, cut, bottom, depth}` each a level (or the view's level) plus an offset; validation top ≥ cut ≥ bottom ≥ depth (plans; mirrored for ceiling plans). Our defaults: top = next level up + 0 (or own level + 300 cm), cut 120 cm, bottom 0, depth = bottom. The 2 m wall rule and the 122 cm adjusted range are built as quoted. Our scale-to-detail rule: 1:200 and smaller coarse, 1:50–1:199 medium, larger fine (our rule; the lesson says the program has its own table). |

## 13. Sections, elevations, callouts, drafting views (2.2.b–2.2.d)

| | |
|---|---|
| BimApp, sections | Drawn in a plan, section, elevation or detail view by two clicks; after the end point the section line and its crop region are selected, and dragging the crop changes the view's depth. Building and wall sections list under Sections; detail sections under Detail Views. |
| Sources | D/GUID-0B7C5662-43EE-4E96-9140-CB346AF6ED5F.htm ("Create a Section View"): "Open a plan, section, elevation, or detail view." "The depth of the section view changes accordingly." D/GUID-C8EDE015-4AE9-4A49-AB1B-AAEE04845B17.htm ("About Section Views"): "Detail sections appear in the Detail Views branch." |
| BimApp, far clip | Elevation, section and callout views have Far Clipping (Clip without line, Clip with line, No clip) and Far Clip Offset. D/GUID-FDE17051-D7D0-4A2F-9A22-D015DA1108E0.htm ("Cut by the Far Clip Plane"); the option names were read on that page. |
| BimApp, elevations | The default template has four elevations (north, south, east, west); more exterior or interior elevations are placed near a wall, Tab turns the arrowhead; the arrowhead shows in a plan only while the elevation's crop meets that plan's view range. |
| Sources | D/GUID-819DC7D0-FDAC-420E-ABDD-2E944211F331.htm ("About Elevation Views"): "4 elevation views are included: north, south, east, and west." "The elevation view arrowhead is visible in a plan view." D/GUID-2FFF0589-6793-4719-A081-EAFDFE940391.htm ("Create an Elevation View"): "you can press Tab to change the position of the arrowhead." |
| BimApp, callouts | A callout can be added to a plan, section, detail or elevation view and creates a callout view whose parent is that view; deleting the parent deletes the callout. A detail callout creates a detail view; a view callout creates a view of the parent's type; a reference callout points to an existing detail or drafting view. |
| Sources | D/GUID-B05CE566-A607-42DC-99E4-7FAF442B31BA.htm ("About Callout Views"): "You can add a callout to a plan, section, detail, or elevation view." "If the parent view is deleted, the callout is also deleted." D/GUID-0B2E5E33-7410-47AB-91E4-B76B0D9D7E87.htm ("About Callout Types"): "When you add a detail callout to a view, BimApp creates a detail view." D/GUID-219DF8FC-093C-47A4-A5C0-84BBF2DA3974.htm ("About Referencing a Callout View"): Reference Other View points to a detail or drafting view (option name read on the page). D/GUID-34B3A4F2-8D79-4475-8AFD-D8C108F30130.htm ("Create a Detail View"): "From the Type Selector, select Detail View: Detail." |
| BimApp, drafting | A drafting view holds details not associated with the model, drawn with the detailing tools; the New Drafting View dialog asks a name and a scale. D/GUID-F4D8EDE8-800D-4760-855B-39F00D069113.htm ("Drafting Views"): "unassociated, view-specific details that are not part of the modeled design." D/GUID-31AB33A6-9403-4DC4-88E5-1C83FFD3E942.htm ("Create a Drafting View"): "enter a value for Name, and select a value for Scale." |
| UNVERIFIED | How BimApp names new section, elevation and callout views (still, 2026-12-29: D/GUID-0B7C5662 lists them under "Sections grouping of the Project Browser" and says "You can cycle through section heads and section tails", no names); the section head's look. Not taught; our names are our own. |
| Ours | View kinds `section` (subtype building / wall / detail), `elevation` (exterior / interior; four made with a new project, our placement around the model), `callout` (detail / view; `parent`), reference callouts as markers in the parent pointing to a detail or drafting view, `drafting` (name + scale, no model). Far clip: the same three options. Markers (section line, elevation arrow, callout box) are drawn in other views by the rules above; drawn in our own graphic style. |

## 14. 3D views, section box, cameras (2.2.e, 2.2.f)

| | |
|---|---|
| BimApp, 3D | The default 3D view is opened from the 3D View drop-down; a camera is placed in a plan, section or elevation by a click for the camera and a click for the target; with Perspective cleared the view is orthographic; camera views are named 3D View1, 3D View2, ... |
| Sources | D/GUID-BE8BAB99-53E3-4B8E-856A-20286FF8F8BB.htm ("Create a Perspective 3D View"): "Click in the drawing area to place the camera." "Drag the cursor to the desired target and click to place it." D/GUID-693A01C2-4EC2-440A-822C-DF5C11E50896.htm ("Create an Orthographic 3D View"): "On the Options Bar, clear the Perspective option." |
| BimApp, section box | Turned on under Extents in the view's properties; its drag controls resize it; it clips the visible part of the 3D view. D/GUID-BC219BE7-2917-47A8-9596-71C6C01659CF.htm ("Change the Extents of a 3D View"): "On the Properties palette, under Extents, select the Section Box option." "use a section box to clip the viewable portion of a 3D view." |
| BimApp, camera (2026-12-29) | D/GUID-DA6290AF-BE0B-43C5-9759-A874BAB5447B.htm ("Modify the Camera Position"): "Drag the handles to vary the field of view (FOV)." D/GUID-BE8BAB99-53E3-4B8E-856A-20286FF8F8BB.htm: "assigns a name to the view: 3D View1, 3D View2, and so on." Section box: D/GUID-BC219BE7-2917-47A8-9596-71C6C01659CF.htm "Select the section box and use the drag controls to modify the extents"; from a plan, "right-click the 3D view name, and click Show Section Box." |
| UNVERIFIED | Default camera eye height (still, 2026-12-29: D/GUID-5492CCEA-EDE1-4C2E-B828-6D7077465441.htm "The Eye Elevation height is measured from the internal origin of the model.", no default). Not taught. |
| Ours | `3d` views (orthographic or camera), `box3d` section box set by its two corners in the view's properties (no drag handles: our limit), `camera = {eye, target, persp}` (persp off: parallel projection); camera placed by two clicks in a plan at the level + 160 cm (our rule). Names "3B 1"/"3D 1" (our words). |

## 15. Crop region and annotation crop (2.2.g)

| | |
|---|---|
| BimApp | The model crop cuts model and detail elements at its boundary; the annotation crop removes an annotation that touches it; annotations of hidden or cropped model elements are not shown even inside the annotation crop; the annotation crop is off by default in primary views and on in dependent and callout views; perspective views have no annotation crop. |
| Source | D/GUID-87B694BA-048C-4190-BA4B-68C136E163E8.htm ("About the Crop Region"): "fully crops annotation elements when it touches any portion of the annotation element." "Perspective 3D views do not support the annotation crop region." "does not display by default when you show crop regions in a primary view." |
| BimApp, properties | Crop View, Crop Region Visible, Annotation Crop (View Properties page, §11). |
| Ours | `crop = {on, visible, annotation, box, pad}` as in p2a-spec §2.1; the three rules above built as quoted; defaults as quoted. |

## 16. Duplicating views (2.2.h)

| | |
|---|---|
| BimApp | Duplicate copies the model view without annotation; Duplicate with Detailing copies annotation and detailing too; both copies are then independent. Duplicate as Dependent makes a view linked to the original: changes in either show in both. |
| Source | D/GUID-E1274C64-CD88-45DC-AE31-61211742F2F2.htm ("Duplicate Views"): "An exact duplicate of the view is created, without the annotation and detailing items." "duplicated as well as the annotation and detailing elements." "Changes made to either the original or duplicated view are reflected in both views." |
| BimApp, dependent | D/GUID-BC6381E1-5337-412F-A2C4-1ED990D31E2E.htm ("Dependent Views"): "Make multiple copies of a view that are dependent on the primary view." |
| BimApp, dependent (2026-12-29) | D/GUID-EF8CCDA0-9946-49FA-B7AB-2B94470525D2.htm ("About Dependent Views"): "A dependent view inherits view properties and view-specific elements from the primary view."; kept in step: View Scale, visibility settings, Visual Style, Phase, View Range and others; "The following properties can vary between the primary view and dependent views:" Orientation, Identity Data (not View Template), Scope Box, extents (not View Range, Associated Level); use: "crop the view into smaller segments so you can place them on sheets." D/GUID-8D44336D-00A3-4218-8442-5ED235D8D326.htm ("Create Dependent Views"): "You cannot create a dependent view from another dependent view."; "the dependent view displays under the primary view."; Rename is optional. |
| UNVERIFIED | The default name of a duplicate or dependent copy (still, 2026-12-29). Not taught. |
| Ours | `duplicateView(p, id, "plain" | "detailing" | "dependent")`. Our rules: a dependent keeps only its own name and crop; every other property and every annotation is the primary's (an annotation added in a dependent belongs to the primary); no dependent of a dependent. |

## 17. View display: visibility/graphics, hide/isolate, reveal, templates, underlay (2.3.a, 2.3.b)

| | |
|---|---|
| BimApp, category overrides | In each view a category can be hidden or overridden: Visible, Halftone, Projection Lines, Surface Patterns, Surface Transparency, Cut Lines, Cut Patterns; model categories can also take a detail level. Clearing Visible hides the category and its subcategories in that view. |
| Sources | D/GUID-CFE335EC-D17A-447C-999D-4D2E91C62C77.htm ("Override Graphic Display of Element Categories"): "you can override the visibility or graphic display for a selected category" D/GUID-87A17889-83BA-4C8F-A6B4-9A47B0869015.htm ("Specify Element Category Visibility"): "all subcategories for that category will not be visible in the view." |
| BimApp, element overrides | Per element and per view: visibility, halftone, projection and cut lines, surface patterns, transparency; not stored in view templates. D/GUID-C8976D73-6590-4D65-9B41-626F48F4D9BB.htm ("Override Visibility and Graphic Display of Individual Elements"): "In each view, you can change the visibility or graphic display for selected elements." "Individual element overrides are not stored in view templates." |
| BimApp, which wins | D/GUID-67D3D6DB-E78D-4711-B9C3-4D30F1C22205.htm ("Element Visibility Override Hierarchy"): a ten-item list, "1 is the highest priority and 10 is the lowest priority."; element overrides (items 2 and 4) rank above category overrides (items 8, 9) and object styles (10). |
| BimApp, hide (permanent) | Hide in View: Hide Elements, Hide Category, Hide by Filter. D/GUID-B056FB7C-084E-4580-86A9-5735EA92CB7C.htm ("Hide Elements"): Hide Category means "all elements of that category are hidden in the view." |
| BimApp, temporary hide/isolate | Isolate Category, Hide Category, Isolate Element, Hide Element; Reset Temporary Hide/Isolate; Apply Hide/Isolate to View makes it permanent. D/GUID-A5E51D5E-8E18-4834-8A2F-8B4E3E6379A1.htm ("Temporarily Hide or Isolate Elements or Element Categories"): "reverts back to its original state when you close the project" |
| BimApp, reveal | D/GUID-B61C4920-0F8D-4243-9AD5-C75EC5BF0C53.htm ("Reveal and Unhide Hidden Elements"): "All hidden elements display in color, and visible elements display in half-tone." Unhide Element / Unhide Category; "This procedure only reveals elements hidden using visibility and graphics controls and filters." |
| BimApp, temporary view properties | C/GUID-C70CAB27-1DBF-4A54-87CA-953DDB223727.htm ("Video: Temporary View Properties"): changes to a view with a template "without affecting the view template"; turning it off restores the template's settings. C/GUID-AB09B293-747B-4DA0-AFAA-77BBF42193D5.htm ("Select a Temporary View Template"): Temporarily Apply Template Properties, Restore View Properties (names read on the page). |
| BimApp, view templates | A template is a collection of view properties; applying copies them once; assigning links the template so later template changes reach the view and the controlled properties are greyed in the view; Include chooses which properties a template carries; a template can be made from a view. |
| Sources | C/GUID-C3B5FB82-3247-48F6-82F0-73011A0F8027.htm ("About View Templates"): "A view template is a collection of view properties" "Later changes to the view template do not affect the view." (apply). C/GUID-04997596-563C-4F09-B623-A77A320A8B65.htm ("Assign a View Template"): "Later changes to the view template are automatically applied to any linked views." "view properties that are controlled by the assigned view template display in gray". C/GUID-A84B0E96-DD75-4D3E-AB24-C723839873FD.htm ("Create a View Template"): "The Include option allows you to select the properties that will be included" and "These view properties will not be overridden when you apply the view template." |
| BimApp, template properties | C/GUID-66D789A8-AB92-4AF0-B884-DF3A3302E117.htm ("View Template Properties"): View Scale, Scale Value, Display Model, Detail Level, Parts Visibility, V/G Overrides Model / Annotation / Analytical Model / Import / Filters / Worksets / Design Options, Model Display, Shadows, Sketchy Lines, Depth Cueing, Lighting, Realistic, Background, Far Clipping, Underlay Orientation, View Range, Orientation, Phase Filter, Discipline, Color Scheme Location, Color Scheme, System Color Schemes, Depth Clipping, Rendering Settings (names read on the page). |
| BimApp, visual styles | D/GUID-12C2D6B0-71ED-490E-9CC6-AD3C635F092B.htm ("Visual Styles"): Wireframe "with all edges and lines drawn, but with no surfaces drawn."; Hidden Line "except those obstructed by surfaces."; Shaded; Consistent Colors "shaded according to their material color settings."; Textures; Realistic. |
| BimApp, detail level | C/GUID-229C4AE8-9C31-422A-97B7-943607C55D1A.htm ("Specify the Detail Level for a View"): Coarse, Medium or Fine from the Properties palette or the View Control Bar. A/GUID-7657DF90-6AE2-4543-BFDA-7735A8424B1C.htm ("About Compound Walls"): "Because wall layers are not displayed in coarse detail level," |
| BimApp, underlay | D/GUID-77184183-E245-4F3B-8486-617E9A9FB296.htm ("Create an Underlay"): Range: Base Level chooses the level; "Range: Top Level is automatically set to one level above the Base Level." Underlay Orientation: Look Up or Look Down. "The underlay displays in halftone in the plan view." |
| BimApp, printing | D/GUID-A5E51D5E-8E18-4834-8A2F-8B4E3E6379A1.htm ("Temporarily Hide or Isolate…"): "Temporary Hide/Isolate also does not affect printing." (lesson 10, A139). Confirmed 2026-12-29 by D/GUID-AE5EDF3B-4A91-41A0-BFF1-C7B37C0DE7F0.htm ("About Printing Views and Sheets"): "The print job includes elements that have been hidden from a view" (by Temporary Hide/Isolate) (the tool's PDF export already ignores temporary state). |
| BimApp, detail levels (2026-12-29) | M/GUID-08E47F82-BFA1-4CAB-B2EA-6C8DC9049AD8.htm ("Compound Structure"): at Medium or Fine "the layers of the compound element are represented."; "At Coarse detail level, only the boundaries of the compound element display." (so for wall layers Medium and Fine draw alike). Underlay: https://example.invalid/removed-link Select Underlay Elements: "be able to select elements contained in an underlay." Templates: C/GUID-A84B0E96-DD75-4D3E-AB24-C723839873FD.htm "Clear the Include option to remove properties from the template." |
| UNVERIFIED | The exact colours of the temporary-mode borders (we do not copy colours anyway); what else Medium and Fine draw differently in loadable families (family-defined). Not taught. |
| Ours | Category and element overrides (visible, halftone, projection line colour/weight/pattern, cut line, surface colour, transparency, category detail level) with the precedence element > category > defaults (a subset of the quoted hierarchy: no filters, phases, linework tool). Permanent hide = an override `visible: false`. Temporary hide/isolate and temporary view properties are session state (never saved), shown by a frame in our own accent colour. Reveal: hidden shown in colour, the rest in halftone, as quoted. Templates: apply / assign / create from view / Include per property, controlled properties read-only in the view; our template property set: scale, detail level, display model, visual style, view range, underlay orientation, far clipping, category overrides (model and annotation), no element overrides. Visual styles in 2D views: wireframe, hidden line (default), shaded, consistent colours; in 3D the same four. Coarse: layered elements as one solid-filled outline; medium and fine: layers (our rule beyond the quote). Underlay: base level, top level (one above by default), Look Down / Look Up, drawn in halftone. |

## 18. Text (3.1)

| | |
|---|---|
| BimApp, placing | Leader options none, one segment, two segments, curved; vertical and horizontal alignment on the Paragraph panel; click once for a non-wrapping note, click and drag for a box that sets the width. |
| Source | D/GUID-40F23940-DA0A-4731-866C-EFF7B960D2E1.htm ("Add a Text Note"): "The text box specifies the width of the text note" and "Click once to place the note." |
| BimApp, editing | D/GUID-BEEAE120-5B0F-45C1-AA63-5771B886800C.htm ("Edit a Text Note"): "Use the rotate control to rotate the note." "resize the text box on a non-wrapping text note, the text note becomes wrapping." Add a leader to a selected note (step read on the page). |
| BimApp, instance properties | D/GUID-66B71640-3481-46D9-8322-9016EF940258.htm ("Text Note Instance Properties"): Horizontal Align "Sets the horizontal justification of the text (Left, Center, or Right)."; Vertical Align "(Top, Middle, or Bottom)"; Keep Readable "never displays upside-down"; Left/Right Attachment; Arc Leaders. |
| BimApp, text types | D/GUID-4E9F0CC4-5447-46A1-B291-F1D93F72DE4C.htm ("Text Note Type Properties"): Background, Show Border, Leader Arrowhead, Color, Line Weight, Text Font, Text Size, Width Factor, Bold, Italic, Underline (names read on the page). D/GUID-E1664999-4EEB-4526-9096-1B92646218FD.htm ("Video: Change Text Size"): "The printed size of the text is defined in the Type Properties" "change the size of text placed with the Text tool, create a duplicate". |
| BimApp, model text | A/GUID-29383BC3-332D-4021-864D-AE173B7F9E63.htm ("Model Text"): "Model text is a work plane-based 3D element" Type properties change "the font, size, and other aspects for an entire family of model text." |
| BimApp, view-specific (2026-12-29) | https://example.invalid/removed-link ("Model Versus Annotation Elements"): text "is visible only in the view in which you place it." https://example.invalid/removed-link "Like dimensions, text notes are view-specific annotation objects." |
| UNVERIFIED | BimApp list of fonts. Not taught. |
| Ours | `text` annotation elements (system family "Text", types with font, size in mm on paper, bold, italic, underline, width factor, background opaque/transparent, border, leader arrowhead, colour); instance: text, at, width (0 = no wrap), rotation, keep readable, horizontal and vertical alignment, leaders (none / one / two segments; curved left out). `modeltext` model elements on a level (type font/size/depth, instance text, rotation), drawn in plans and 3D. Font choice is generic (sans-serif, serif, monospace); the PDF writes every font as the one embedded sans (our limit, said in the UI). |

## 19. Tags (3.2)

| | |
|---|---|
| BimApp, tag by category | Load the tag families first; Tag by Category: orientation horizontal / vertical (or model), optional leader with attached or free end; highlight the element and click. D/GUID-D0F587E1-863F-4BDB-8347-2D018EE2406F.htm ("Tag by Category"): "Before attempting this procedure, load the necessary tags for elements that need a tag." "Highlight the element to tag, and click to place the tag." |
| BimApp, tag all | D/GUID-13EA386B-E613-4126-B634-67BEC622177E.htm ("Tag All Not Tagged"): all objects in the current view or only the selected ones, several tag categories at once, optional leader and length, horizontal or vertical; "The desired tag families must be loaded into the project" |
| BimApp, room tags | A/GUID-6DB755B9-1830-4CCA-A358-511AC9D48FC6.htm ("Room Tags"): "such as room number, room name, computed area, and volume." "Rooms and room tags are separate but related BimApp components." A/GUID-5FBF2AA2-B811-4443-9DBB-9DE62191F332.htm ("Tag a Room"): "Click in a room to place the room tag." "then only one room is tagged." |
| BimApp, editing in the tag | D/GUID-C524A9F5-B014-4917-AC1A-96EF56E224D5.htm ("About Tag Labels"): an editable label means "the tag becomes a control when selected"; with several parameters, "click the selected tag to open the Change Parameter Values dialog". |
| BimApp, door number | A/GUID-08C6541F-4974-489E-B941-F365628B2884.htm ("Door Instance Properties"), Mark: "enumerates instances within a category by increasing the value by 1"; a duplicate: "BimApp warns you, but allows you to continue using it." |
| BimApp, door/window tags (2026-12-29) | D/GUID-F9B6BB41-CC51-49C8-A17D-DE0F16340E17.htm ("Create Sequential Tags for Doors or Windows"): "The tags automatically number based on the Mark parameter for doors and windows."; "For windows: On the Properties Palette, change the tag from Type Mark to Mark." (so a window tag starts on Type Mark); "All doors and windows number sequentially regardless of type." |
| UNVERIFIED | What happens when a tag edits a type parameter (D/GUID-C524A9F5 says only "Click the selected tag to edit the parameter value."); what the default room tag shows (A/GUID-6DB755B9, A/GUID-FA88005E list Show Area / Show Volume / Show Room Number, no defaults). Not taught as facts. |
| Ours | `tag` annotation elements: `host` element, head position, orientation, leader (attached / free end). Tag families are loadable (library: door, window, room, wall, column, component); a new project loads door, window and room tags (our rule); a category without a loaded tag family cannot be tagged (as quoted). The tag's type names the parameters it shows (door tag: Mark; window tag: Mark; room tag: name + number, area optional). Editing the tag's text writes the host's parameter (`setParam`, or `setTypeParam` after a confirmation naming the count, our rule). Door marks: duplicate is a warning, the next door gets the next unused number (as quoted). Room marks keep P1's rule (numbers unique, behaviour-map §4). A room tag is placed by clicking in the room; the P1 room label becomes a room tag element on migration. |

## 20. Dimensions (3.3)

| | |
|---|---|
| BimApp, kinds | D/GUID-0CCBFE40-9F0C-4869-BC4E-76E0A8E7BF67.htm ("About Permanent Dimensions"): aligned, linear, angular, radial, diameter, arc length; "Dimensions are like other annotation elements; they are view-specific." D/GUID-BD91C1BE-4FBC-41F0-AC82-5C60A545EAC6.htm ("About Locking Permanent Dimensions"): "Unlock dimensions to allow their values to be modified and to move referenced elements." |
| BimApp, changing a value | D/GUID-575DC14F-5571-4BB5-ACF3-991A8F49758F.htm ("Change a Dimension Value"): "Select an element that the dimension references." ... "The element moves to satisfy the new dimension requirement." |
| BimApp, lock | D/GUID-BD91C1BE-4FBC-41F0-AC82-5C60A545EAC6.htm ("About Locking Permanent Dimensions"): "lock dimensions so the dimension values cannot be changed" |
| BimApp, equality | M/GUID-4AD7D371-F757-4BFF-9F3C-8321A77D3A02.htm ("Constraints"): "An equality constraint appears as an EQ symbol near the dimension line" M/GUID-49BED671-4239-4684-9DCF-38D8A8E84C57.htm ("Video: Work with Equality Dimensions"): "equalize the distances between the dimensioned model elements and constrain them". M/GUID-CBBA70BA-0FBA-4CC5-807E-517A2654075A.htm ("Remove Constraints"): "appears with a slash through it when the equality constraint is not applied." Deleting the dimension: "Click Unconstrain in the warning dialog to remove the constraint." |
| BimApp, witness lines | D/GUID-A7C5D9BD-BA91-4D94-9073-7C1C158A3910.htm ("Dimensions"): "You can move witness lines to new references for temporary and permanent dimensions." D/GUID-CC56A87E-E4FA-4E3B-8C50-ED7503EE5AB5.htm ("Add a Witness Line to a Dimension"): Edit Witness Lines, then "Click the element for which you want to add a new witness line". D/GUID-976E93EE-726A-4D4B-A46A-E8109C2C7CD0.htm ("Delete a Witness Line"): "To remove reference points for a permanent dimension, delete their witness lines." |
| BimApp, types | D/GUID-0AD483DF-3721-4F5E-96DB-720A80231620.htm ("Dimension Type Properties"): Tick Mark, Line Weight, Witness Line Extension "beyond the tick mark", Text Size, Text Font, Units Format, Dimension String Type (names read on the page). |
| BimApp, witness lines and text (2026-12-29) | D/GUID-035C0EF4-7474-47F6-AA36-672322FD10FB.htm ("Move the Witness Line for Permanent Dimensions"): "Left-click the witness line control to change the reference point for that element."; for a wall it "toggles the reference point among the centerline, the interior face, and the exterior face"; right-click › Move Witness Line, "Drag the witness line to the element to be referenced." D/GUID-ECEF06B7-D034-4FD8-BC20-37D9C37FF583.htm: "drag the text to a new location" by the blue handle; "Click Reset Dimension Text Position." EQ: M/GUID-08891DA1-73C1-45D3-9DE2-DAB016763AB6.htm moving one wall: "all walls move together at a fixed distance."; anchor: D/GUID-87AC3B7E-86C6-4069-874F-0B36E84CCBB7.htm "The element that is anchored remains stationary". |
| UNVERIFIED | Which references move when EQ is first clicked; that a locked dimension makes a wall follow another moved by a typed value; whether radial/diameter dimensions take detail arcs; keeping an invisible constraint after deleting its dimension (we do not build it). Not taught. |
| Ours | `dimension` annotation elements: kinds aligned, linear (horizontal/vertical of the view), angular, radial, diameter (arc length left out); references to wall faces, wall centre and core faces, grid lines, levels (in sections/elevations), detail lines, element points; segment values computed; a segment's value is typed with one referenced element selected and that element moves (unlocked only). Lock per segment and EQ per string, kept by a small propagation solver (p2a-spec §5.3). Witness lines: add, delete, move to another reference. Dimension types (tick: arrow / slash / dot, line weight, extension, text size, font, units digits). Deleting a dimension that carries a lock or EQ asks to remove the constraint (our rule: no hidden constraints). |

## 21. Schedules (3.4)

| | |
|---|---|
| BimApp, creating | D/GUID-6D4DBBDA-3611-40CD-9A45-BE40EB07188A.htm ("Create a Schedule or Quantity"): View › Schedules › Schedule/Quantities, "Select a component from the category list.", Schedule building components, phase, then Schedule Properties. |
| BimApp, what it is | D/GUID-73090B70-8A13-4E12-909C-F25D724D5BA7.htm ("About Schedules"): "A schedule is a tabular display of information" "All schedules update automatically when you modify the model." |
| BimApp, fields | D/GUID-F7D48874-EDB0-454B-8E5B-19C551A78978.htm ("Select Fields for a Schedule"): Available Fields to Scheduled Fields; "shows the order in which they appear in the schedule." Calculated Parameter (formula). |
| BimApp, filters | D/GUID-C5140A8E-EDB3-4C99-84F0-9299D5136369.htm ("Filter Data in a Schedule"): "up to 8 filters, and all filters must be satisfied" "Filters are case sensitive." |
| BimApp, sorting and grouping | D/GUID-3ED9C7F0-C340-4317-BCE6-327638ED4A39.htm ("Sort and Group Fields in a Schedule"): Sort by / Then by, Ascending or Descending, header, footer (title, count, totals), blank line; Itemize every instance: "This option displays all instances of an element in individual rows." "multiple instances collapse to the same row based on the sorting parameter." "If you do not specify a sorting parameter, all instances collapse to one row." |
| BimApp, editing data | D/GUID-AB32AD2D-69DB-4982-BC5E-0C3499E8BFAC.htm ("Modify a Schedule"): "To edit a cell, click in it." "changes to a type are propagated to all instances of that type" |
| BimApp, export | D/GUID-B2CCAC4F-1D38-4D5D-B4D1-95619D1B7EBE.htm ("Export a Schedule"): File › Export › Reports › Schedule; delimited text; field delimiter tab, space, comma or semicolon; text qualifier single quote, double quote or none; "One row: only the bottom column header exports." |
| BimApp, filters (2026-12-29) | D/GUID-C5140A8E-EDB3-4C99-84F0-9299D5136369.htm: "You can create up to 8 filters, and all filters must be satisfied"; "Filters are case sensitive." D/GUID-4E74B262-0555-4FBC-B26D-3F8B4A69A6AA.htm (video): "Next select 'Begins with' in the next drop down menu." Sheet lists export as schedules: D/GUID-73090B70-8A13-4E12-909C-F25D724D5BA7.htm "A sheet list is a schedule of the sheets in a project." with D/GUID-B2CCAC4F ("Open a schedule view." › File › Export › Reports › Schedule). |
| UNVERIFIED | The full list of filter operators; how many Then-by levels (D/GUID-3ED9C7F0 says only "Select additional sort fields for Then By, if necessary."); that an instance cell edit writes that one element's parameter (D/GUID-AB32AD2D says only "To edit a cell, click in it." and that type changes propagate). The lesson teaches the quoted sentences; the instance case is shown in our tool as our rule. |
| Ours | `project.schedules` (p2a-spec §2.4): category, fields (built-in instance and type parameters, Family, Type, Family and Type, Level, Count), up to 8 filters (all must hold, case sensitive; our operators: equals, does not equal, greater than, less than, contains, begins with), up to 4 sort levels with header / footer / blank line, itemize, grand totals. Cells of writable parameters are edited in place and write the element (instance) or the type (type, with the count), read-only ones are greyed. Export: tab-delimited TXT with double quotes (and CSV), "one row" header. |

## 22. Detailing (3.5)

| | |
|---|---|
| BimApp | D/GUID-AE0A058B-3615-4DBF-A973-3E0ED3338919.htm ("Detailing Tools"): "Use detail lines to add information or sketch over existing elements." Masking regions: "Create masking regions to obscure elements in a view." Insulation: "Place insulation in a wall detail that shows all the material for the wall." D/GUID-A3EE5845-235D-4764-BF6D-3BA89C5C3686.htm ("Draw Detail Lines"): "detail lines are view-specific, like detail components and other annotations." |
| BimApp, regions | D/GUID-183D9B1E-6554-4C19-9EA9-B32C8D2A5C9D.htm ("Work with Filled Regions"): type properties "Fill pattern, Masking, Line Weight Number, and Color"; area read-only, it "cannot be scheduled or tagged." D/GUID-BA1CC420-A7F9-43A6-873D-E1B0A47CB617.htm ("Add a Masking Region to a Project View"): sketches must form "closed loops." |
| BimApp, detail components | D/GUID-40A09EB9-C28D-43D0-815D-18519042845D.htm ("About Detail Components"): "line-based 2D elements that you can add to detail views or drafting views." "They scale with the model, rather than the sheet." |
| BimApp, insulation | D/GUID-2868EB50-8B36-473B-9CFB-93DFE39F7A31.htm ("Work with Insulation"): "Insulation is sketched similar to model lines."; Insulation Width; Insulation Bulge to Width Ratio (1/x); "in a detail view or a drafting view". |
| Ours | `detailline` (line styles as types: thin, medium, wide, dashed), `region` (filled region types: pattern solid / diagonal / cross / dots / none, masking yes/no, line weight, colour; closed loops; area read-only, not schedulable), `masking` (a region family that draws white with no pattern), `detail` (detail components: loadable 2D families from our library, point-based or line-based, drawn in model size), `insulation` (a path with width and bulge ratio). All view-owned (annotation elements, §2.3 of the spec). |

## 23. Modify tools (1.8.b–1.8.h)

| | |
|---|---|
| BimApp, trim/extend | M/GUID-D9AB5E1D-2D76-4D92-8000-24B78AAF09CC.htm ("Trim and Extend Elements"): Trim/Extend to Corner, Single Element, Multiple Elements; "make sure you click the part of the element to be retained." For a selection box, the parts on the side where the box started are kept (read on the page). |
| BimApp, align | M/GUID-9C867721-1970-4ECC-90F1-3C112B9EC2E6.htm ("Align Elements"): "Select the reference element (the element to align other elements to)." "Select Lock to apply a constraint between the elements as they are aligned." Aligning ends "extends the lengths of the aligned walls or beams"; aligning centres "moves the aligned walls or beams." |
| BimApp, offset | M/GUID-7D416FFB-36A2-4B98-95D1-0A007DCD51CE.htm ("Move or Copy Elements with the Offset Tool"): Graphical or Numerical (a positive value), Copy, the side chosen by the cursor; a single element or a chain of one family (option names read on the page). |
| BimApp, mirror | M/GUID-DF735D0A-A051-43C0-B21B-E8F6CBAFD5C3.htm ("Mirror Elements"): Mirror - Pick Axis and Mirror - Draw Axis; "pick only a line or a reference plane that the cursor can snap to."; to move instead of copy, clear Copy. |
| BimApp, split | M/GUID-40DAA2D0-9797-4937-AE6B-51EC92D599BC.htm ("Split Elements"): "at a selected point, or removes a segment between 2 points."; "On the Options Bar, select Delete Inner Segment." (also on M/GUID-D9AB5E1D-2D76-4D92-8000-24B78AAF09CC.htm, "Trim and Extend Elements") M/GUID-17697733-43F6-4A80-8D0D-0526823ABEA0.htm ("Split Elements with a Defined Gap"): Joint Gap on the Options Bar, from 1/16 inch to 1 foot; "The element splits into 2 independent elements." |
| BimApp, arrays | M/GUID-683B5686-405B-4B0F-BEBB-465EA61C61D3.htm ("Create a Linear Array"): Group And Associate; Number "Specifies the total number of copies (of the selected elements) in the array."; Move To 2nd "the spacing between each member", Last "the entire span of the array"; Constrain. M/GUID-1674C690-A934-4AD9-8C3B-A2624B1EC46B.htm ("Create a Radial Array"): drag the centre of rotation, an Angle value, Move To Last "defines the location of the last member of the array." |
| BimApp, scale | M/GUID-59F3A185-1585-47AC-B237-3CF642516A95.htm ("About Resizing and Scaling Elements"): the Scale tool takes "lines, walls, images, links, DWG and DXF imports, reference planes"; graphical scale, M/GUID-E64739B6-E5DA-46FE-B3C1-CA4D295557CD.htm ("Scale Graphically"): "the first click determines the origin"; "You cannot resize pinned elements." "All walls in the selection must have the same base level." M/GUID-9E609888-A806-4526-BE5A-D5B1131854FC.htm ("Scale Numerically"): "the element increases to be twice its original size." |
| BimApp, pin | M/GUID-D9EDB8DB-2D08-40B2-9979-2F1A5B5962F6.htm ("Use Pins to Lock Elements in Place"): "When you pin a modeling element, it cannot be moved."; deleting: "BimApp warns you that the element is pinned."; it "can still move if it is set to move with nearby elements"; a level moving still moves it (read on the page). |
| BimApp, paste aligned | M/GUID-4E8562EC-38C4-485E-A86D-D459096187AF.htm ("Paste Aligned Elements"): Aligned to Selected Levels "you can paste them into one or more levels."; Aligned to Selected Views (view-specific elements); Aligned to Current View; Aligned to Same Place "into the same place from where you cut or copied them."; Aligned to Picked Level "in an elevation view." |
| BimApp, more (2026-12-29) | Mirror, Rotate, Array and the other Modify tools remember their options: https://example.invalid/removed-link "Settings used for tools from the Modify tab of the ribbon are remembered" Rotate: M/GUID-9C25D11A "Press the Spacebar to rotate the element clockwise in 90 degree increments." Trim/Extend Multiple: M/GUID-D9AB5E1D-2D76-4D92-8000-24B78AAF09CC.htm "Draw a selection box around the elements to trim or extend." (right to left: crossing; left to right: inside; the side where the box starts is kept). Undo: M/GUID-BAB2E354-D036-4B8D-AD69-74597D7EFA88.htm "keyboard shortcut Ctrl+Z to undo actions one at a time." |
| UNVERIFIED | Whether Number counts the original (still, 2026-12-29: A107, Change an Array M/GUID-2C116CC2, Arrays of Elements M/GUID-4029D78F and the radial page M/GUID-1674C690 do not say); a metric Joint Gap range (M/GUID-17697733: "limited to values between 1/16” and 1’ (Imperial)."; ours converts it: 0.16–30.48 cm); (BimApp Delete Inner Segment is on the 2026 pages, see the split row; the tool has no such option); whether Copy is on in Mirror on a fresh install (the page only says to clear it; the setting is remembered); the direction of a typed Rotate angle; whether Tab cycles references in Align. Not taught beyond the quotes. |
| Ours | `app/modify.js` (p2a-spec §6): trim/extend (corner, single, multiple; the clicked part kept; box selection side rule) on linear elements (walls, separation lines, grids, detail lines, sketched railings); align (reference first, then target; ends extend, centres move; Lock adds an alignment constraint); offset (graphical/numerical, copy, side by cursor, a chain of walls or lines); mirror (pick axis: a grid, wall line, separation or detail line; draw axis; Copy on by default, our reading); split (walls, separation and detail lines, sketched railings; gap 0.16–30.48 cm); arrays (linear and radial, Number = total including the original, our rule; Move To 2nd / Last; radial: centre clicked, angle typed; with Last a whole turn is shared by all members, an angle that stacks a copy is refused, our rules; no Group and Associate: copies are not grouped, our limit); scale (walls and detail/separation lines only; walls of one base level; pinned refused); pin / unpin (move, rotate, mirror, offset, align, trim, scale, drag refused; delete asks; columns with Moves with grids and level changes still move them, as quoted); copy to the clipboard and paste aligned (selected levels, same place, current view, selected views, picked level in an elevation). |

## 24. What the mirror tasks export (P2a)

| | |
|---|---|
| BimApp, PDF | D/GUID-773AD069-024B-425E-8B9A-05D5246BDD16.htm ("Export a PDF File"): File › Export › PDF; Current Window, Visible portion of current window, Selected views/sheets (option names read on the page). |
| BimApp, schedule text | §21, "Export a Schedule". |
| BimApp, IFC annotations (2026-12-29) | D/GUID-E029E3AD-1639-4446-A935-C9796BC34C95.htm ("IFC Export Setup Options"), Export 2D plan view elements: "include 2D elements supported by IFC export (notes and filled regions)."; "Export only elements visible in view" is another option. Sheets, revisions, dimensions and tags are not named. |
| UNVERIFIED | Whether BimApp PDF keeps text as text (still, 2026-12-29: D/GUID-773AD069, D/GUID-5DDD101F, D/GUID-EDEA2E5D "About Vector Processing and Raster Processing" and the LT "About Printing to PDF" do not say); so PDF exports are checked by a self-check list, not by the checker. Whether BimApp IFC export writes sheets, revisions, dimensions or view settings. |
| Ours | Model changes (1.8.x): IFC4 export, checked by the checker. Schedules (3.4.x) and the door/room numbers of 3.2.d: delimited text from Export a Schedule, checked by a new schedule checker (tab, comma, semicolon or space; quotes or none). Views and annotation (2.2.x, 2.3.x, 3.1, 3.2.a–c, 3.3, 3.5): PDF export of the named views with a self-check list in the mirror task. |

# P2b: sheets, title blocks, viewports, revisions, printing

Pages below were opened on **2026-12-28** for P2b (BimApp 2026 help, fetched as HTML and read as text; every URL answered
200 under `cloudhelp/2026/ENU/`). Same rules as above: a URL and a short quote per claim, our own wording elsewhere,
**UNVERIFIED** where no primary page said it; "Ours" points to `docs/p2b-spec.md`, and "our rule" marks a choice no page
makes. Prefixes `D/` and `C/` as in the P2a part.

The objective wording was re-read on 2026-12-28 in the CertBody CERTU PDF (objectives.json `source`, ©2022, page text
extracted with pdftotext): 3.6 "Create and arrange sheet composition"; 3.6.a "Place and adjust a view on a sheet" with
the sub-items "Change the size of the view", "Adjust view title and extension line", "Activate/deactivate a view";
3.6.b "Enter information on a title block".

## 25. Sheets (3.6)

| | |
|---|---|
| BimApp, what a sheet is | D/GUID-6D569C3B-B473-4AA9-BB2F-B93088D7D9A9.htm ("About Sheets"): "you create a sheet view for each sheet in the construction document set." A viewport is "a representation of the drawing or schedule when it is placed on a sheet". Sheets are listed in the Project Browser "under Sheets (all)". |
| BimApp, adding a sheet | D/GUID-E2E171B1-3E6C-4E16-93E6-958175806BC9.htm ("Add a Sheet"): View › Sheet Composition › Sheet; "In the New Sheet dialog, select a title block from the list." "Select None to create a Sheet without a title block." Load loads another title block. Change the default number and name; "If the number is already in use, a warning dialog appears." "The sheet number and name display in the Project Browser under" Sheets. |
| BimApp, sheet properties | D/GUID-AAD676E4-B98A-414C-829E-59143BB958DC.htm ("Sheet Instance Properties"): Sheet Number "An identifier for the sheet in the construction document set."; Sheet Name "Brief description of the sheet."; Approved By, Designed By, Checked By, Drawn By, Sheet Issue Date ("separate from the Project Issue Date label"); Scale: with views at different scales "this parameter shows the value 'As indicated'."; Current Revision "the sequence number of the most recent revision displayed on the sheet."; Current Revision Description; Appears In Sheet List ("If you clear the check box, the sheet is excluded from sheet lists."); Revisions on Sheet (Edit). Several sheets can be edited at once: "You can change the Sheet Issue Date for several sheets in one step." |
| BimApp, scale override | D/GUID-D3E7FDC3-57AB-4497-AB87-D195476254C2.htm ("Add Views to a Sheet"): "Use the title block type parameter 'Scale Override (Multiple Values)'" for another value than As indicated. |
| UNVERIFIED | The default number and name a new sheet gets (still, 2026-12-29: D/GUID-E2E171B1 "Change the default number and name that BimApp assigned"; D/GUID-AAD676E4 gives no default); whether the warning for a used number stops the change. Not taught beyond the quotes. |
| Ours | `project.sheets` (p2b-spec §2.1): number (unique: SHEET_NUMBER_TAKEN, our stricter rule), name, the sheet parameters above, inList (on by default), extra revisions; a new sheet takes a title block type or none. The sheet's Scale is computed: one scale "1 : n", several "Gösterildiği gibi / As indicated"; a scale override is a sheet parameter (our simplification of the type parameter). Number default: the last sheet's number with its trailing digits + 1, first "A101" (our rule). |

## 26. Title blocks and their information (3.6.b)

| | |
|---|---|
| BimApp, what a title block is | D/GUID-647C7077-BF9E-45EE-9E14-3614AD974998.htm ("Title Blocks"): "A title block is a template for a sheet"; it can also show project, client and sheet information, "including issue dates and revision information." D/GUID-BF1569A8-9FC7-4005-928F-86A9B3B87562.htm ("About Title Blocks"): "Title blocks define the size and appearance of a drawing sheet." "You create a title block family using the Family Editor." |
| BimApp, two kinds of information | D/GUID-5641C187-D1CC-494F-B20D-E01C46489DE8.htm ("Add Custom Fields to a Title Block"): project-specific "applies to all sheets in the project"; sheet-specific "differs for each sheet within a project." "Whenever you change project-specific information, BimApp updates all sheets in the project". Custom fields are shared parameters bound to "Sheets for a sheet-specific field" or "Project Information for a project-specific field", shown in the title block with labels. |
| BimApp, entering project information | D/GUID-183531FC-83D3-4C75-B912-3877142DA319.htm ("Enter Project-Specific Information for Title Blocks"): "Project-specific information is data that remains the same on all sheets of a project." Either "Click on the placeholder text for project-specific information in the title block." or Manage › Settings › Project Information. C/GUID-EB9706CA-CE7E-4C80-9081-6A8F5A3D9A2F.htm ("Specify Project Information"): Organization Name, Organization Description, Building Name, Author, Project Issue Date, Project Status, Client Name, Project Address, Project Name, Project Number (names read on the page); "It can also be used in title blocks on sheets." |
| BimApp, entering sheet information | D/GUID-2C756AC2-D141-4A75-A6D6-347CC2B1338E.htm ("Enter Sheet-Specific Information in a Title Block"): "such as the sheet name and number, designer, and reviewer."; on the sheet (click the placeholder text) or "On the Properties palette for the sheet, change the values". |
| BimApp, changing the title block | D/GUID-B6C13F00-7837-4348-A77F-6FA19A3C4AEE.htm ("Change the Title Block Used on a Sheet"): "select the desired title block from the Type Selector."; delete it and drag another from the Project Browser ("If the sheet contains views and schedules, they remain in place"); View › Sheet Composition › Title Block places one on a sheet that has none. |
| BimApp, its border and PDF | D/GUID-B687C849-67F0-4616-ABBC-05BD127DC5BA.htm ("Create a Title Block"): predefined sizes or New Size; the border lines "represent the printed paper size"; geometry "must fit within this border in order to be visible when exported to PDF". |
| Not copied | No title block graphic of the program is copied or described: our title block's layout, lines and type are our own design (p2b-spec §4.2). |
| UNVERIFIED | Which labels the program's default title blocks carry (no page lists them); whether clicking a placeholder that shows a project parameter writes Project Information (still, 2026-12-29: D/GUID-183531FC says "Click on the placeholder text for project-specific information in the title block." and puts "BimApp updates all sheets" after the Project Information method only; we read it so). Not taught as the program's. |
| Ours | Title block families of our library (`titleblock.std`: types A0–A4 by paper size) with label fields bound to a sheet parameter or a project-information parameter; Project information (`project.info`) with the ten parameters above; a label is edited on the sheet (double click) or in the sheet's properties / the Project information dialog; project fields update every sheet (it is one value). No family editor: no custom fields (OUT). |

## 27. Views on sheets: placing, one sheet per view (3.6.a)

| | |
|---|---|
| BimApp, what can go on a sheet | D/GUID-D3E7FDC3-57AB-4497-AB87-D195476254C2.htm ("Add Views to a Sheet"): "floor plans, site plans, ceiling plans, elevations, 3D views, sections, detail views, drafting views", rendered views. "Each view can be placed on one sheet only." To show it on two sheets, "create duplicate views, and place each one on a different sheet." "Legends and schedules can be placed on multiple sheets." (also D/GUID-11DF8D4E-1B68-4655-A066-8D7AD39D3EED.htm, "Schedules on Sheets": "The same schedule can reside on multiple sheets.") |
| BimApp, how | Same page: "locate the view, and drag it onto the sheet."; or "In the Views dialog, select a view, and click Add View to Sheet."; "a viewport for the selected view moves with it. Click to place"; to move it, "select its viewport, and drag it." Open Sheet from a view's right-click menu in the Project Browser (read on the page). |
| BimApp, pin | D/GUID-B6A884E3-D807-4943-9B89-1425C78EBA71.htm ("Lock the Position of a View on a Sheet"): "lock it in place so that it cannot be moved inadvertently." (Modify | Viewports › Pin). |
| BimApp, viewports | D/GUID-1C003A37-EBBE-4C11-8235-9C4EFF653521.htm ("About Viewports"): "you can activate the view and modify the building model from the sheet." Viewports apply to project drawings; "They do not apply to schedules." |
| BimApp, scales and printing | D/GUID-37399CD8-F17D-4469-8476-19AB40BECCC5.htm ("Best Practices: Printing"): "To print drawings to scale with a title block", create a sheet and add views; "You can include multiple views at different scales on the same sheet." |
| BimApp, dependent views on sheets (2026-12-29) | D/GUID-EF8CCDA0-9946-49FA-B7AB-2B94470525D2.htm: dependent views exist to "crop the view into smaller segments so you can place them on sheets." (§16). |
| UNVERIFIED | Whether the Views dialog lists views already on a sheet (still, 2026-12-29: D/GUID-D3E7FDC3 says only "In the Views dialog, select a view, and click Add View to Sheet."); the detail number a viewport gets (only Sheet Instance Properties' example: "The referencing detail number for the section view is 1."). Not taught. |
| Ours | A viewport element per placed view (p2b-spec §2.3): VIEW_ON_SHEET refuses a second placement, with the sheet's number; schedules (the sheet list too) may be placed on many sheets; 3D and camera views cannot be placed in P2b (VIEW_KIND, OUT: no 2D drawing of a 3D view yet; the lesson says the program can). Drag from the project tree onto the open sheet, or Place view (a list), then a click places it; drag moves it; Pin. Detail numbers 1, 2, … in placing order per sheet (our rule). |

## 28. Adjusting a view on a sheet: size, title, extension line (3.6.a i–ii)

| | |
|---|---|
| BimApp, size | The size on the sheet follows the view's scale and crop. D/GUID-845EF7F7-C374-40F3-A02D-072338F8819B.htm ("Modify a View on a Sheet"): "Adjust the crop of the view."; scale on the View Control Bar. D/GUID-B5F93423-5EAE-4E8E-8A64-8CE62165958A.htm ("Resize Crop Regions Graphically"): "Drag the blue arrow controls to the desired size." D/GUID-1B290480-EBE4-441D-8CB4-1746F2B7336A.htm ("Resize Crop Regions Explicitly"): "explicitly set the height and width of a crop region in paper space." (Size Crop: "the same size as the region on a sheet"). |
| BimApp, view title | D/GUID-9E543EBA-47C1-41B1-B70B-F170F5823E8F.htm ("About View Titles on Sheets"): "by default BimApp displays a view title."; "View titles do not display for schedules." D/GUID-9935AD1A-4ADF-400F-9CE4-6C270F638871.htm ("Modify a View Title on a Sheet"): renaming the view "changes the name of the view in the Project Browser and on the sheet"; or "for Title on Sheet, enter the view title to display on the sheet."; the line: "Drag the controls to shorten or lengthen the horizontal line."; the title: "Hover the cursor over the view title and drag to a new position." Add Views to a Sheet: "To change the view title that displays on the sheet, double-click the title". |
| BimApp, viewport types | D/GUID-685D80C6-279C-4C47-9826-1483DDD0312E.htm ("About Viewport Types (Title Marks)"): "Viewport types (also known as title marks) define settings for viewports." D/GUID-C14857FF-4907-4AF3-B111-1D926F7B166E.htm ("Viewport Type Properties"): Title ("to omit a view title, select none."), Show Title Yes / No / "When multiple viewports: Display view titles only when a sheet contains multiple views.", Show Extension Line ("The extension line displays only if the view title displays."), Line Weight, Color, Line Pattern, Preserve Title Position. Duplicated in Type Properties (D/GUID-EBA45F1D-B5E6-4541-A84D-8AC8846D424F.htm, "Create a Viewport Type"), chosen in the Type Selector (D/GUID-14D1EF9A-302B-44C2-BC87-25CE63A91CAA.htm). |
| BimApp, view title types | D/GUID-7D5FC825-2037-48A8-B36C-1E059E3E0395.htm ("About View Title Types"): what the title shows "(such as the view name, number, and scale)"; "You create and edit view title types using the Family Editor." |
| BimApp, Preserve Title Position (2026-12-29) | D/GUID-C14857FF-4907-4AF3-B111-1D926F7B166E.htm: "Preserves overrides to the viewport title size and position when changed to another view."; "The default state is Un-checked". |
| UNVERIFIED | Whether resizing a crop on a sheet keeps the model where it is on the paper (we keep it, our rule). Not taught beyond the quotes. |
| Ours | Size: the crop box handles of a selected viewport are dragged on the sheet (they set the view's crop, turning it on), or the crop's width and height are typed in paper mm; the scale is the view's. Title: the view's `titleOnSheet` (empty: the view's name), edited in the viewport's properties or by double-clicking the title; the title is dragged; the extension line's end is dragged. Viewport types (system family "Viewport"): title standard / none, show title yes / no / multiple, extension line yes / no, line weight, colour, pattern. Our own view title layout (number, name, scale), no view title family editor (OUT). |

## 29. Activating a view on a sheet (3.6.a iii)

| | |
|---|---|
| BimApp | D/GUID-845EF7F7-C374-40F3-A02D-072338F8819B.htm ("Modify a View on a Sheet"): select the viewport, Modify | Viewports › Activate View; "BimApp displays the sheet title block and its contents in halftone." "Only the contents of the active view display normally."; dimensions, text notes, crop, scale can be changed; "double-clicking the viewport on the sheet may also activate the view." (an Options setting); to deactivate, "double-click outside of the view, or right-click, and click Deactivate View." Overlapping views: "press Tab until the correct view highlights." |
| BimApp, Pan Active View (2026-12-29, re-read) | D/GUID-845EF7F7-C374-40F3-A02D-072338F8819B.htm: "Pan the view within its viewport"; "The crop region for the view does not move."; "Right-click the activated view, and click Pan Active View." Read together: the view's contents move under a crop that stays. Not built (OUT). |
| Ours | Activate view (the viewport's properties, the sheet strip, and a double click on the viewport: our default for the option) and Deactivate view (button, a double click outside the viewport, Esc: our addition). While active, the view's own tools work on it in place; the title block, the other viewports and the sheet's own elements are drawn halftone and cannot be picked. |

## 30. Sheet lists (plan row: sheet lists)

| | |
|---|---|
| BimApp | D/GUID-233FB492-FC9F-4707-81EF-9F9D11922E35.htm ("Sheet Lists"): "A sheet list is a schedule of the sheets in a project." (View › Create › Schedules › Sheet List). D/GUID-70FBA451-8A4F-4144-8E29-516B4E266877.htm ("About Sheet Lists"): "You can use a sheet list as a table of contents". D/GUID-9E7032E7-62D7-4A72-AE0A-2E665A0E249F.htm ("Create a Sheet List"): Fields, Filter, Sorting/Grouping, Formatting, Appearance tabs; it "displays under Schedules/Quantities." D/GUID-F9DD1C58-CB89-4FE5-95F9-470E5678634B.htm ("Omit Sheets from a Sheet List"): "clear Appears In Sheet List. This option is selected for all sheets by default." |
| BimApp, export (2026-12-29) | D/GUID-73090B70-8A13-4E12-909C-F25D724D5BA7.htm ("About Schedules", Drawing Lists): "A sheet list is a schedule of the sheets in a project."; D/GUID-B2CCAC4F-1D38-4D5D-B4D1-95619D1B7EBE.htm: "Open a schedule view.", then File › Export › Reports › Schedule. So a sheet list exports like other schedules. Placeholder sheets: OUT. |
| Ours | A schedule of category "sheet" (schedule.js, p2b-spec §2.6): fields Sheet number, Sheet name, Drawn by, Checked by, Designed by, Approved by, Sheet issue date, Current revision, Current revision description, Current revision date (the last is ours), Scale; sheets with inList off are left out; export as P2a schedules. |

## 31. Revisions, clouds, tags, revision schedules (plan row: revisions)

| | |
|---|---|
| BimApp, what | D/GUID-0F2A9A13-0A88-4D18-9DF7-C0296DE0FFE4.htm ("Revisions"): "Track revisions using revision clouds, tags, and schedules." (View › Sheet Composition › Sheet Issues/Revisions). |
| BimApp, entering | D/GUID-6D0F082A-B25F-4712-83C1-0DFE83D2000B.htm ("Enter Revision Information"): Add; "For your first revision, edit the values for the existing (default) revision row."; Numbering "select Numeric, Alphanumeric, or None."; Date; Description (shown in revision schedules); Issued to, Issued by, Issued; Show None / Tag / Cloud and Tag ("This option is the default."). |
| BimApp, numbering | D/GUID-4F962FA3-1998-4993-94DE-CB5BCD5F46A0.htm ("About Numbering for Revisions"): "By default, one Numeric and one Alphanumeric sequence are available."; the Sequence "maintains an overall, project-based sequence for all revisions, regardless of their individual numbering schemes". D/GUID-182323BA-8A69-4167-AD92-573079BA9D09.htm ("About Revision Cloud Numbering"): "Numbering Per Project: (default)"; per sheet, "BimApp numbers clouds relative to the sequence of other clouds on the sheet." D/GUID-FCA2A6D2-81C1-454A-AF28-9E9795C3C23A.htm ("Change the Order of Revisions"): Move Up / Move Down; "the number assigned to each revision changes accordingly." |
| BimApp, issuing | D/GUID-2D52A7D3-AE23-4FB8-9ED3-D019AF16CF11.htm ("Issue a Revision"): once Issued "you can no longer change information for that revision."; "you can no longer assign the issued revision to additional (new) revision clouds."; "You cannot edit revision clouds to which the issued revision is assigned."; to change, "clear Issued, make the changes, and then select Issued again." |
| BimApp, deleting | D/GUID-27D1DB03-570B-4659-918A-F6E28A0446FE.htm ("Delete Revisions"): "You cannot delete a revision that has been issued."; "You must have at least one revision"; its clouds and tags go with it; the rest are re-sequenced. |
| BimApp, clouds | D/GUID-DC05B0D4-DF6E-4EB9-B46A-15C5EF09216A.htm ("Add a Revision Cloud"): "You can sketch revision clouds in all views except 3D views."; sketch mode, Finish; "Press the spacebar while drawing to flip the direction of the arcs"; the minimum arc length is the Arc Length option of the Sheet Issues/Revisions dialog, for all clouds; a new cloud gets "the latest revision assigned to any view on that view’s sheet". D/GUID-68440F22-FFCD-42CD-8EC1-CF1F1784A587.htm ("Assign a Revision to a Revision Cloud"): "by default BimApp assigns the most recent revision to the cloud."; "You can assign one revision to each cloud". D/GUID-8D28AD5A-5217-47C5-AF5E-42A8BD3A235F.htm ("Revision Cloud Properties"): Revision, Revision Number ("depends on the assigned revision and the cloud numbering method", read-only), Revision Date, Issued to, Issued by (read-only), Mark, Comments. |
| BimApp, tags | D/GUID-0F8EF11F-A6C1-4D50-AC40-FC2C4CD6DA7E.htm ("Tag a Revision Cloud"): Tag By Category; "Numbers in the tags reflect the revisions assigned to the clouds." "On sheets, these tag numbers can differ."; leader, Pick New Host. |
| BimApp, revision schedules | D/GUID-0328A204-D5FB-4149-9D3F-635341D8AAB2.htm ("About Revision Schedules on Sheets"): "Most title blocks for sheets include a revision schedule."; with clouds in a placed view "the revision schedule automatically displays information about those revisions." D/GUID-3ED5BC90-F8C1-49C9-87C5-367BDEFE3648.htm: "When designing a title block, you can include a revision schedule." D/GUID-9A72F51F-6DE4-4353-93E3-1D62B036AAE6.htm ("Specify the Revisions to Include in a Revision Schedule"): sheet properties › Revisions on Sheets › Edit, a list "including the sequence information, description, and revision date"; revisions of clouds on the sheet are "automatically selected, and they are read-only." |
| UNVERIFIED | The characters of the default Alphanumeric sequence and the start of the Numeric one (still, 2026-12-29: D/GUID-4F962FA3 and D/GUID-B9D66AAC "Customize Numbering" give no defaults); whether each scheme counts only its own revisions (ours: it does; D/GUID-4F962FA3 says the Revision Number is generated "from the Sequence, the numbering scheme, and its options", not how); custom sequences (OUT); the two pages' slightly different wording of a new cloud's default revision (ours: the last revision in the sequence that is not issued); (clouds on a sheet itself: verified 2026-12-29, D/GUID-C9215297-DAF2-4317-9F14-D9CD75EC9BE6.htm "Add a revision cloud to the sheet."; "if the revision cloud is placed in the view, or on the sheet."); revision schedule columns of the default title blocks; Merge Revisions (OUT). |
| Ours | `project.revisions` in sequence order and `project.revisionSettings` {numbering by project / by sheet, arc length mm} (p2b-spec §2.5); revision clouds (annotation elements in 2D views and on sheets, loops sketched like regions, Space flips the arcs while drawing); revision tags (a tag family whose label is the revision number); the title block's revision table lists the revisions of clouds in its viewports and on the sheet plus those ticked in Revisions on sheet. |

## 32. Printing and PDF export of sheets (plan row: printing)

| | |
|---|---|
| BimApp, PDF export | D/GUID-773AD069-024B-425E-8B9A-05D5246BDD16.htm ("Export a PDF File"): File › Export › PDF; Current Window, Visible portion, Selected views/sheets; "The export setup controls the Size, Orientation, Appearance, Output Processing, naming rules, and Options."; naming "<SheetNumber>-<SheetName>"; "select Combine selected views and sheets into a single PDF file". D/GUID-DE8C98E7-FF9F-4C00-9719-F57FC45D92E3.htm ("Setup PDF Naming Rules"): "The values for naming rules are separated by a hyphen by default." |
| BimApp, printing | D/GUID-2E9ACAF3-4563-4820-8E33-1E70ACC0FB00.htm ("Print Views and Sheets"): printing selected views and sheets to a file, "BimApp creates one file per view or sheet."; a single file: print to PDF. D/GUID-8B7424DD-C07A-4FD7-B4DB-5F7F6F14D8E8.htm ("Print to PDF"): "Combine Multiple Selected Views/Sheets into a Single File." or Create Separate Files. D/GUID-C9D5E601-C402-41A4-8521-4233EC8B03D3.htm ("Work with View/Sheet Sets for Printing"): Check All, Check None, Save As; "You cannot transfer this view/sheet set to other projects." |
| BimApp, setup | D/GUID-5DDD101F-4BB7-46B5-8B4A-603FF1B7B4A1.htm ("Print Setup Dialog"): Paper, Orientation (Portrait, Landscape), Paper Placement, Zoom: fit to page or "zoom to a percentage of the original size"; Colors (Black Lines, Grayscale, Color); Hide crop boundaries, Hide unreferenced view tags, Replace halftone with thin lines. D/GUID-AE5EDF3B-4A91-41A0-BFF1-C7B37C0DE7F0.htm ("About Printing Views and Sheets"): output is "What You See Is What You Get (WYSIWYG), with a few exceptions"; crop boundaries do not print by default. |
| BimApp, Zoom 100% (2026-12-29) | D/GUID-4EDFE3F4-D965-4B01-8CE7-B75A5CCBDE73.htm ("Video: Printing", 2026 help, recorded in BimApp 2017): 100% zoom: "print the views using the scales listed in the view properties."; "be sure the paper size matches the size of the titleblock." |
| UNVERIFIED | Whether the PDF export setup (not print setup) offers a zoom (A335 names none); whether the program's PDF keeps text as text (§24); the page size it writes for each title block. |
| Ours | `sheets/export.js` (p2b-spec §6): the chosen sheets (a list with check all / none; saved sheet sets in the project) as one PDF (a page each, its paper the title block's size, 1 mm on paper = 1 mm in the file: true scale) or one PDF per sheet in a zip, named `<number>-<name>.pdf` (hyphen as quoted, our default rule); crop boundaries never printed; colour as on screen (no Black Lines option, OUT). |

## 33. What the P2b mirror task exports

| | |
|---|---|
| Ours | Lesson 14 (p2b-spec §9): the sheet list as delimited text (Export a Schedule, §21), read by the checker (sheet numbers and names, drawn by, current revision); the sheets as one combined PDF, read only for its page count and page sizes (warnings: §32's UNVERIFIED); the rest (a viewport's size, title and extension line, activation, a title block's project fields, clouds and tags) on a self-check list against the PDF. |

## 34. Verification pass of 2026-12-29 (items from the lessons' sources.md and the specs)

Every UNVERIFIED item of `bim/lessons/*/sources.md` (section D), of this map and of the specs was searched again on
2026-12-29 (help.vendor.com 2026 first; standards.buildingsmart.org for IFC4). The table with every result is
`docs/verify-2026-12-29.md`; the rows that settle a lesson item are:

| | |
|---|---|
| BimApp, stair landing from two runs (1.6.a) | A/GUID-2C23930C-1277-4B7A-9EE7-5CCDE59CA6B1.htm ("Create a Landing Component by Picking Two Runs"): Landing › Pick Two Runs; "The landing is created automatically to connect the 2 runs."; the runs must come from "the same stair assembly editing session" and share a start or end level; or "select the Automatic Landing option during run creation". |
| BimApp, ramp landings | A/GUID-3CCCB8E9-2ABB-495D-8B3E-079A4986D65C.htm: the Run tool: "straight runs, straight runs with landings, and spiral ramps."; A/GUID-D0A28BE6-BDD0-43D3-A2A5-3F0C867C55E5.htm Maximum Incline Length: "the maximum amount of consecutive rise in a ramp before a landing is required." How a ramp landing is drawn stays UNVERIFIED. |
| BimApp, Defines slope | https://example.invalid/removed-link ("Part 5: Create a Roof"): "On the Options Bar, for Overhang, enter 600, and select Defines slope." |
| BimApp, redundant rooms | https://example.invalid/removed-link one room gets the area, "the others will display “Redundant Room.”" |
| BimApp, curved walls | A/GUID-05BAFEAA-5186-484E-80F4-8D900C454748.htm ("Place a Wall"): the Draw panel lets you "sketch rectangular, polygonal, circular, elliptical or arced layouts." M/GUID-4042EE5F-6E2D-4DD3-BCC6-91103246EED1.htm ("About Sketching Arcs"): "drawing the chord that connects the 2 ends of the arc". |
| IFC4, Pset_ prefix | https://standards.buildingsmart.org/IFC/RELEASE/IFC4/ADD2_TC1/HTML/schema/ifckernel/lexical/ifcpropertyset.htm: sets "not declared as part of the IFC specification shall have a Name value" "not including the "Pset_" prefix." (ifc-map.md §5 can drop its UNVERIFIED note). |
| IFC4, door hand | .../ifcsharedbldgelements/lexical/ifcdoortypeoperationenum.htm (same base): SINGLE_SWING_LEFT "The hinges are on the left side" "viewed in the direction of the positive y-axis." |
| Built in the tool after this pass (O-T) | true arc walls, joined walls following a moved or dragged wall with Shift and Disjoin, Trim/Extend multiple by a box, witness line cycling and dragging, dimension text drag and reset, section box face controls, several top hosts, redundant rooms, Duplicate giving the new type: sources and our rules in p2b-spec.md §16. |
| Still open | How BimApp writes walls, openings, roofs, columns, grids, stairs, railings, materials and type names to IFC4; names in BimApp default library and templates (families, types, fonts, levels, title block labels); railing count per host; a ramp's run length from Ramp Max Slope; roof base against a picked wall; shaft and floor at the same height. These need a real BimApp export or a session in BimApp (the pilot); no help page says them. |
