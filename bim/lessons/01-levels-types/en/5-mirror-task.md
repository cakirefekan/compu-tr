---
lesson: 01-levels-types
kind: mirror-task
lang: en
title: "Mirror task: the same house shell in BimApp, then IFC4"
objectives: [2.1.a, 2.1.b, 1.5.a, 1.5.b, 1.1.a, 1.1.b, 2.4.a, 2.4.c, 1.3.a, 1.2.a, 1.2.b, 1.7.a, 1.7.b, 1.3.d]
minutes: 75
tool: BimApp
checker: bim/public/app/check/ifccheck.js (MIRROR_01)
---

# Mirror task: the same house shell in BimApp, then IFC4

Build the model you made in bim.compu.tr in the tutorial (1-tutorial.md) in real BimApp now, and export it as IFC4.
When you give the file to the checker, it tells you what matches, what does not, and what the likely reason is.

This page does not walk through BimApp buttons one by one. Each step says **what to do and how BimApp behaves**, and
gives Vendor help page on the subject for the details. The pages are the BimApp 2026 help, opened on 28 December
2026 (sources.md). If you use another release, open the page with the same title in your release's help.

This lesson is independent of Vendor; BimApp is a trademark of Vendor. If you have no access to BimApp, skip this
task; the question bank (questions.json) is answered without the software.

## The target model

| | |
|---|---|
| Levels | two storeys: ±0.00 and +3.00 m; one reference level: +3.60 m, no plan, not a storey |
| Grids | 1 and 2 (vertical, 8 m apart), A and B (horizontal, 6 m apart) |
| Wall type | named `L01-EXT`; exterior to interior 3 cm plaster, 8 cm insulation, 19 cm brick (core), 2 cm plaster: 32 cm |
| Walls | 4 walls of this type, on the grids, by their centre line, drawn clockwise; from the ±0.00 level to the +3.00 level |
| Floor | on the ±0.00 level, from the walls |
| Door | 90 × 210 cm, in the wall on grid A |
| Window | 120 × 120 cm, sill 90 cm, in the wall on grid 2 |
| Room | on the ±0.00 level, number 1, name Living; area about 43.6 m² (BimApp default area setting) |
| Instance difference | the wall on grid B has the reference level (+3.60) as its top constraint |

The insulation starts at 5 cm and goes to 8 cm in step 10, as in the tutorial.

## Steps

1. **Start a new project** (from a metric template). If you like, set the length unit to centimetres: the unit
   changes only how values are displayed.
   Set Project Units: https://example.invalid/removed-link

2. **Levels.** Open an elevation view. Select two of the template's levels and set their *Elevation* to 0 and 300 cm;
   delete other levels or clear their *Building Story* flag. Then add one more level with the *Level* tool at 360 cm,
   with *Make Plan View* cleared: BimApp counts it as a non-story, reference level. Clear its *Building Story* flag too.
   The steps below name the levels by their elevation (±0.00, +3.00, +3.60), whatever names your template gives
   them; you may rename them (for example `Level 0`, `Level 1`, `Parapet`) to match the tutorial.
   Add Levels: https://example.invalid/removed-link
   Level Instance Properties: https://example.invalid/removed-link

3. **Grids.** In the plan of the ±0.00 level, draw two vertical grids 8 m apart and two horizontal grids 6 m apart with the
   *Grid* tool. BimApp numbers grids automatically; click the number of the horizontal ones and make them `A` and `B`.
   Add Grids: https://example.invalid/removed-link

4. **The wall type.** Select a basic wall type, *Edit Type*, *Duplicate*, name `L01-EXT`. In the type's *Structure*
   property, *Edit* opens the layer editor; make the layers, exterior to interior, 3 cm plaster, **5 cm** insulation,
   19 cm brick (between the core boundaries), 2 cm plaster, and give each a function and a material. The type's
   *Width* should be 29 cm. Try making a layer 2 mm: BimApp does not accept a layer (other than a membrane) thinner
   than 4 mm. After *Duplicate*, BimApp gives the new type to the selected element ("the new type is assigned to the
   selected element"): look at the Type Selector.
   Create a New Family Type in a Project: https://example.invalid/removed-link
   Wall Type Properties: https://example.invalid/removed-link
   Open the Edit Assembly Dialog for Compound Walls: https://example.invalid/removed-link
   Edit Layers in a Compound Structure: https://example.invalid/removed-link
   Rules for Assigning Layers for Compound Walls: https://example.invalid/removed-link

5. **Walls.** In the plan of the ±0.00 level choose the wall tool, type `L01-EXT`. Before drawing, set the height
   (top constraint) to the +3.00 level and the location line to *Wall Centerline*, turn chaining on, and draw the four
   walls by clicking the grid intersections **clockwise**: A/1 → B/1 → B/2 → A/2 → A/1. Vendor page on the
   location line: "When you draw a wall from left to right, its exterior face (Finish Face: Exterior) is at the top by
   default." So clockwise walls have their exterior layers outside; the Spacebar flips a wall's interior/exterior
   orientation while you draw. Select a wall and look at its properties: *Top Offset* is enabled while *Top
   Constraint* is a level.
   *Pick Lines* (optional, not checked): choose the *Grid* tool and, on the *Draw* panel, *Pick Lines*, "to snap the grid to an
   existing line, such as a wall." Click one wall and look where the grid lies. The walls of this model sit on the
   grids, so the new grid may land on an old one: zoom in. The page does not say which line of the wall the grid
   takes; that is for you to see, not something this lesson teaches. Then undo it: "use the keyboard shortcut Ctrl+Z to undo actions one at a time." The model keeps its four grids.
   Undo an Action: https://example.invalid/removed-link
   Place a Wall: https://example.invalid/removed-link
   Wall Instance Properties: https://example.invalid/removed-link
   About the Wall Location Line: https://example.invalid/removed-link

6. **Floor.** On the ±0.00 level, with the architectural floor tool, make a closed boundary by picking the walls (*Pick Walls*
   is the default) and finish edit mode. In BimApp the floor boundary must be a closed loop.
   Create a Floor: https://example.invalid/removed-link

7. **Door.** Choose the door tool. If the type selector has no suitable single door type, load a family. Duplicate a
   door type and make its width 90 and height 210 cm; see in the *Type Properties* dialog whether these are type or
   instance properties in that family (it can differ between families). Place the door in the wall on grid A: the
   opening in the wall is cut automatically.
   Load Families: https://example.invalid/removed-link
   Place a Door: https://example.invalid/removed-link
   Doors: https://example.invalid/removed-link

8. **Window.** The same way, make a 120 × 120 cm window type, place it in the wall on grid 2, instance property *Sill
   Height* 90 cm. Check that *Head Height* is 210 cm.
   Place a Window: https://example.invalid/removed-link
   Window Instance Properties: https://example.invalid/removed-link

9. **Room.** In the plan of the ±0.00 level choose the room tool; upper limit the +3.00 level, offset 0; click inside the walls. In the
   properties, *Number* `1`, *Name* `Living`. *Area* is read-only and computed from the room-bounding elements.
   Create a Room: https://example.invalid/removed-link
   Room Instance Properties: https://example.invalid/removed-link
   About Room-Bounding Elements: https://example.invalid/removed-link

10. **Change the type.** Select a wall, *Edit Type*, and in the layer editor make the insulation **8 cm**. All four
    walls get thicker at once (*Width* 32 cm). Look at the room's area again.
    Families - Essential Skill: https://example.invalid/removed-link

11. **Change an instance.** Select the wall on grid B and set its *Top Constraint* to the reference level (+3.60).
    Only that wall rises; its type stays the same.
    Wall Instance Properties: https://example.invalid/removed-link

12. **A formula (optional, not checked).** Open the window's family for editing. In the family editor's *Family
    Types* dialog, *Add* a family parameter: name `L01 Opening Area`, an area, *Type*. In the *Formula* column write
    the product of the window's width and height parameters; write the names exactly as they appear in that dialog,
    because in BimApp names are case sensitive (like `Width * Height`). Try a sum (`Width + Height`): a length cannot go
    into an area. Load the family back into the project (*Load into Project*).
    Modify Families in a Project: https://example.invalid/removed-link
    Create Family Parameters: https://example.invalid/removed-link
    Use Formulas in the Family Editor: https://example.invalid/removed-link
    Valid Formula Syntax and Abbreviations: https://example.invalid/removed-link
    Troubleshooting: Formulas for Dimensions: https://example.invalid/removed-link
    Load the Current Family into a Project: https://example.invalid/removed-link

13. **Export IFC4.** *File › Export › IFC*. File name `L01-<your name>.ifc`. As the setup choose **IFC4 Design
    Transfer View**. Built-in setups cannot be modified; to change options, duplicate it (or use the in-session setup)
    and in the setup options turn on the IFC common property sets (*Export IFC common property sets*) and base
    quantities (*Export base quantities*). The file type should be plain *IFC* (not zipped, not XML). Export: BimApp
    writes a log file next to the IFC file in the target folder.
    About BimApp and IFC: https://example.invalid/removed-link
    Export a Model to IFC: https://example.invalid/removed-link
    IFC Export Setup Options: https://example.invalid/removed-link

14. **Check it.** Give the file to the checker (`app/check/` on bim.compu.tr; or, in the repository,
    `node bim/lessons/01-levels-types/check.mjs L01-yourname.ifc`). The file does not leave your computer: the check
    runs in your browser or on your machine.

## What the checker looks at

| Check | To pass | Most likely reason if not |
|---|---|---|
| Schema | IFC4 | another IFC version was chosen |
| Storeys | one storey each at 0.00 and 3.00 m (±1 cm) | wrong elevation; or the level is not marked as a storey |
| Wall type | a type whose name contains `L01-EXT` | the type was not duplicated, or got another name |
| Layers | 3 + 8 + 19 + 2 cm (either order) | step 10 skipped (insulation 5 cm); another number of layers |
| Wall count | 4 walls of this type | a wall split in two, drawn twice, or of another type |
| Door, window | each fills an opening, the opening cuts a wall of this type | not hosted in the wall; or the IFC view does not write openings separately |
| Sizes (warning) | 90 × 210 and 120 × 120 cm (±1 cm) | the type was not duplicated, or its values not changed |
| Room | a space with NetFloorArea between 43.32 and 44.46 m² (a GrossFloorArea alone is not taken) | base quantities off; the area setting moved to the wall centre (48.00 m²); walls moved off the grids; a wall does not bound the room |
| Room number and name (warning) | number 1, name Living (or Salon) | the name or number was not set |
| Instance difference | one wall of the type 360 cm tall, the other three 300 cm (±2 cm); read from a Height quantity or the wall's body (a warning if neither can be read) | step 11 skipped, or the type was changed instead of one wall |
| Property set | Pset_WallCommon on the walls | common property sets off |
| Floor (warning) | at least one IfcSlab | no floor, or it was not exported |

Why the area band is wide: which face of the wall a room's area is measured from is a setting. BimApp default is the
wall finish: "By default, BimApp computes the room area using the wall finish as the boundary." That gives 43.62 m²
here, the same as bim.compu.tr. The band also takes the inner core faces (44.16 m², *At wall core layer*), with a
margin for rounding; *At wall center* (48.00 m²) fails, and the checker says so.
Change the Room Area Boundary Location: https://example.invalid/removed-link
