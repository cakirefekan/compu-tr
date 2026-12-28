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
| Ours | `duplicateType(project, typeId, name)` copies all type values (layers included) under a new, unique name in the same family and returns the new type. The selected element is **not** switched to the new type automatically (UNVERIFIED in BimApp, so we do not teach either way; the type editor asks). Rename: `renameType`; names unique within a family. |

## 3. Formulas

| | |
|---|---|
| BimApp | Formula functions and operators listed by Vendor: `+ - * / ^`, `log`, `ln`, `sqrt`, `abs`, `sin cos tan asin acos atan`, `exp(x)`, `pi`, `round(x)`, `roundup(x)`, `rounddown(x)`. Parameter names are case sensitive. |
| Source | https://example.invalid/removed-link ("Valid Formula Syntax and Abbreviations"): "Parameter names in formulas are case sensitive." Rounding: "The round function returns a value rounded to the nearest whole number." Examples on that page: round(3.5) = 4, round(-3.7) = -4, roundup(3.1) = 4, rounddown(3.7) = 3. |
| BimApp, conditions | `IF(<condition>, <result-if-true>, <result-if-false>)`; comparisons `<`, `>`, `=`; Boolean `AND`, `OR`, `NOT`; `<=` and `>=` are not implemented (use `NOT(a>b)`); a yes/no parameter can take a bare condition such as `Length > 40`. |
| Source | https://example.invalid/removed-link ("Use Conditional Statements in Formulas"): "Currently, <= and >= are not implemented." |
| Ours | `app/formula.js`, a subset of the above: `+ - * / ^`, unary minus, parentheses, `sqrt abs sin cos tan asin acos atan round roundup rounddown pi`, `if(c, a, b)`, `and or not`, comparisons `< > =`. **Left out in P1:** `log`, `ln`, `exp` (rarely needed in architectural families; easy to add later). Like BimApp, `<=` and `>=` are rejected with a message that suggests `not(a > b)`. Names are case sensitive. Names with spaces are written as they are (`Rough Width * 2`); the tokenizer matches the longest known parameter name first. Function names are accepted in any case (UNVERIFIED in BimApp; the lesson always writes them in lower case as the Vendor page does). |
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
| Ours | `level` element: `Name`, `Elevation` (instance), `Building Story` (yes/no), `makePlan` (whether it gets a plan in the plan-view list). Levels are added and edited in the level manager ("Levels and grids"; P1 has no level list in the 3D view, and editing a level in a section or elevation view arrives with those views in P2). Changing an elevation moves everything constrained to it. Deleting a level that constrains elements is refused with the list of elements (UNVERIFIED how BimApp behaves; we choose the safe way and do not teach BimApp). |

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
| Ours | `attachTop(wallId, hostId)` / `attachBase`. An attached top follows the lower face of the host along the wall (sampled at the wall's ends and at the host's ridge/valley crossings), so a wall under a sloped roof gets a sloped top. `Top Is Attached` and `Base Is Attached` are read-only. Detach returns to the level constraints. How BimApp resolves several hosts is UNVERIFIED; ours takes one host per end. |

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
| Ceiling | https://example.invalid/removed-link "Specifies the distance this instance is offset relative to the specified level." | `Level`, `Height Offset From Level`, `Room Bounding`, `Area`, `Perimeter`. Automatic placement: the closed wall loop around a clicked point. Whether the offset sits at the ceiling's lower face is UNVERIFIED; ours: offset = lower face (what a reflected plan shows). |
| Roof (footprint) | Boundary lines: https://example.invalid/removed-link "For footprint roofs, specifies a roof line to be a slope-defining line." Overhang "Available only when picking walls." Instance Slope: https://example.invalid/removed-link "without the need to edit the sketch." | Footprint sketch; each edge has `Defines Slope`, `Slope` (angle), `Overhang` (when made by picking walls), and the roof has `Base Level`, `Base Offset From Level`; `Extend into wall (to core)` on the pick-walls tool (ours: "from walls" mode of the floor and roof tools, a check box). Changing the roof's Slope sets it on every slope-defining edge. After placing, each edge's defines-slope, slope and overhang are set one by one (`setRoofEdge`, the Shape block), so gable and shed roofs are made from a footprint; the corners are edited there too (`reshape`). Our own rule: a slope lies in [0°, 90°). |
| Room | https://example.invalid/removed-link Limit Offset: "measuring from the Upper Limit level." Number: "This value must be unique for each room in a project." | `Level` (read-only), `Upper Limit`, `Limit Offset`, `Base Offset`, `Name`, `Number` (unique), `Area`, `Perimeter`, `Unbounded Height`, `Volume` read-only. |
| Stair | https://example.invalid/removed-link Desired Number of Risers: "calculated based on the height between levels." | `Base Level`, `Base Offset`, `Top Level`, `Top Offset`, `Desired Number of Risers`, `Actual Riser Height` (read-only = height / risers), `Actual Tread Depth`, `Width`. Type: `Maximum Riser Height`, `Minimum Tread Depth`; a warning when the actual riser exceeds the maximum. Whether BimApp names those two type parameters this way is UNVERIFIED (the instance page only refers to the maximum riser height); our UI uses its own words anyway. |
| Ramp | Type: https://example.invalid/removed-link "Sets the value for the run (x) to define the maximum slope for the ramp." Also Maximum Incline Length (rise before a landing is required). | Straight run between base and top level; type `Max Slope (1/x)`, `Maximum Incline Length`, `Thickness`; error when the run is too short for the slope. |
| Railing | Type: https://example.invalid/removed-link Railing Height: "The height of the top-most rail in the railing system." | Path (polyline) on a level, or hosted on a stair/ramp side following its slope; type `Railing Height`, `Baluster Spacing`, `Rail Diameter`. Balusters as simple posts. |
| Window/door | https://example.invalid/removed-link Sill Height: "in relation to the level on which this instance is placed." | `Level` (the host wall's base level), `Sill Height`, `Head Height` (read-only = Sill Height + Height; whether it is editable in BimApp families varies and is UNVERIFIED for the general case). |

## 5. Hosted elements cut their host

| | |
|---|---|
| BimApp | Doors are hosted by walls; placing one cuts an opening automatically; a door can be moved along its wall, flipped, or moved to another wall with Pick New Host. |
| Source | https://example.invalid/removed-link ("Doors"): "An opening is automatically cut into the wall to accommodate the door." |
| Ours | Doors, windows and wall openings have `host` (a wall id) and a position along the wall's location line. The host's geometry is built with the hosted elements' cut boxes subtracted (in the kernel, as a 2D cut of the wall's elevation profile, so no boolean engine is needed for straight walls). Moving or deleting the wall moves or deletes its hosted elements (BimApp: UNVERIFIED on a help page we opened; an Vendor Learn video says so, which is not a help page, so the lesson does not quote it). `Flip facing`, `Flip hand`, `pickNewHost(id, wallId)`. Shafts (`opening` with kind `shaft`) cut floors, ceilings and roofs between their base and top levels. |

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
| Layer functions | Structure, Substrate, Thermal/Air Layer, Finish 1, Finish 2, Membrane Layer. Source (the list as given for building pads, the same compound-structure editor): https://example.invalid/removed-link "Membrane Layer. A membrane of zero thickness that prevents water vapor penetration." The 2026 copy of that page was not found (404). The 2026 layer-rules page (https://example.invalid/removed-link) gives the ordering rule: "Layer function priorities cannot ascend from the core boundary to the finish face." It does not list the functions, so the list stays sourced from the 2022 page. The numeric priorities [1]..[5] commonly printed next to the names are **UNVERIFIED** on a 2026 help page; the kernel uses only the order of the list. |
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
| Alt, PageUp | **UNVERIFIED.** About Reserved Keys lists Alt only in Alt+F4 and Alt+Backspace and has no PageUp; the Snaps Dialog and About Sketching Elements name neither; a search of help.vendor.com found no BimApp page saying what Alt or PageUp do while sketching. The tool gives them no job; its Keys dialog says so. A lesson must not teach them until a primary page is found. |
| Dragging | https://example.invalid/removed-link ("Move Elements by Dragging"): "click and drag a selected element to a new location". How BimApp end and shape handles behave (joined walls following, which snaps apply) was not checked: **UNVERIFIED**, not claimed. |
| Ours | **Arc**: the "Arc" box in the wall (line), polygon and railing (line) sketches makes the next piece an arc: its end, then a point it passes through, or a typed radius + Enter (the shorter arc, bulging toward the cursor). Kept as straight pieces of at most 15° (a curved wall is a chain of short straight walls; boundaries and paths get the points). **Pick lines** (floor, ceiling, roof, shaft): grid lines, wall location lines, separation lines and slab/roof edges, picked in order; line i meets line i+1 (trimmed or extended), Finish closes. **Shift** held: horizontal or vertical from the last point (drawing) or from the neighbouring point (dragging). **Tab**: on a wall in Select, highlights its chain of walls joined end to end (a click selects it all); in From walls it switches between the closed chain and one wall; while drawing it steps through the snap points within reach (Shift+Tab back). **Esc**: drops the arc or the sketch, a second Esc leaves the tool; in Select clears the selection. **Space**: a tap flips the selected wall, or a door's or window's facing; held with a drag it pans. **Dragging** in the plan: the selected element's handles (wall, stair, ramp, separation and grid ends; floor, ceiling, shaft and roof corners; sketched railing points; column, component and room points); a circle in a segment's middle adds a point. Snaps: other elements' points on the plan, grid ends and crossings, a point on a grid line, 5 cm steps. **Ramp by boundary**: start edge (two corners: the width), then the far edge (a rectangular boundary only; BimApp boundary and riser lines were not checked, UNVERIFIED). **Room tag**: "Tag on placement" box and a `Tag` yes/no instance parameter that shows or hides the plan label (BimApp places a tag element; lesson 01's source A21 lists *Tag on Placement* on the Options Bar). |
