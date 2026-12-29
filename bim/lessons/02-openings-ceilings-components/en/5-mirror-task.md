---
lesson: 02-openings-ceilings-components
kind: mirror-task
lang: en
title: "Mirror task: the same room in BimApp, then IFC4"
objectives: [1.2.c, 1.3.b, 1.4, 1.3.d]
minutes: 60
tool: BimApp
checker: bim/public/app/check/ifccheck.js (checkLesson with ../expect.json)
---

# Mirror task: the same room in BimApp, then IFC4

Build the room of the tutorial (1-tutorial.md) in real BimApp and export it as IFC4. The checker says what matches,
what does not, and the likely reason.

Each step says what to do and how BimApp behaves, with Vendor help page for the details (BimApp 2026 help, opened on
28 December 2026; sources.md). With another release, open the page of the same title in that release's help.

This lesson is independent of Vendor; BimApp is a trademark of Vendor. Without access to BimApp, skip this task;
the questions (questions.json) are answered without the software.

## The target model

| | |
|---|---|
| Levels | two storeys: ±0.00 and +3.00 m |
| Walls | four basic walls round an 8 × 6 m rectangle (on their centre lines), from ±0.00 to +3.00 |
| Floors | one on ±0.00 (from the walls), one on +3.00 (sketched rectangle) |
| Wall opening | in the south wall: 100 wide, 120 high, sill 90 cm; nothing in it |
| Shaft | 1 × 1 m, its corners at (5.00, 4.00) and (6.00, 5.00) m from the room's south-west corner; from ±0.00 through +3.00 |
| Ceiling | in the room on ±0.00, automatic, lower face 260 cm above the level |
| Furniture | a table on ±0.00, turned 90°; another piece of furniture on +3.00 |

## Steps

1. **Project, levels, walls.** Start a new project from a metric template and make two levels at ±0.00 and +3.00 (as
   in lesson 01's mirror task). In the plan of ±0.00 choose the wall tool, a basic wall type, the top constraint the
   +3.00 level, and draw the four walls with the rectangle tool of the *Draw* panel.
   Place a Wall: https://example.invalid/removed-link
   About Sketching Elements: https://example.invalid/removed-link

2. **Floors.** On ±0.00 make a floor by picking the walls (*Pick Walls* is the default). In the plan of +3.00 make a
   second floor whose boundary you sketch with the rectangle tool, over the room. Both boundaries must be closed loops.
   Create a Floor: https://example.invalid/removed-link

3. **Wall opening.** Open the south elevation (or a section) where the south wall shows. *Wall Opening*
   (Architecture tab, Opening panel), select the wall, sketch a rectangle; then select the opening and use its drag
   controls to make it 100 × 120 cm with its lower edge 90 cm above ±0.00. The page names only drag controls (and
   adding dimensions to the opening), so exact sizes are hard: within 5 cm each way is enough, and the checker tells
   you the size it reads. Look at it in 3D: a hole, nothing in it.
   Cut a Rectangular Opening in a Wall: https://example.invalid/removed-link

4. **Shaft.** In the plan of ±0.00, *Shaft* (Architecture tab, Opening panel); sketch the 1 × 1 m rectangle and
   *Finish Opening*. Its *Base Constraint* is the plan's level by default; in the Properties palette set the *Top
   Constraint* to the +3.00 level. Look at a 3D view: the hole must go through the +3.00 floor (and later the ceiling).
   If it does not, the shaft does not reach far enough: raise its top in the Properties palette.
   Cut a Shaft Opening: https://example.invalid/removed-link

5. **Ceiling.** Open the reflected ceiling plan of ±0.00. Choose the ceiling tool: the automatic ceiling is the
   default; click inside the room. In the Properties palette set *Height Offset From Level* to 260 cm. Look in 3D: the
   shaft cuts the ceiling too.
   Then the sketched way (practice, not checked): open the reflected ceiling plan of +3.00, choose the ceiling tool
   and, on the *Modify | Place Ceiling* tab, *Sketch Ceiling*. With the rectangle tool of the *Draw* panel "sketch a
   closed loop that defines the ceiling boundary", about 2 × 2 m, and *Finish Edit Mode*. Select it and read its
   *Area*; then delete it, so that the file has one ceiling.
   Create a Ceiling: https://example.invalid/removed-link
   Ceiling Instance Properties: https://example.invalid/removed-link

6. **Furniture.** In the plan of ±0.00, *Component* (Architecture tab, Build panel). In the Type Selector choose a
   table; if there is none, *Load Family* and load a table from the furniture category. Before clicking, press the
   Spacebar to turn it; place it. Then in the plan of +3.00 place a second piece of furniture (any family of the
   furniture category: a family of another category, such as a generic model, is written to IFC as another class).
   Place a Component: https://example.invalid/removed-link
   Load Families: https://example.invalid/removed-link

7. **Export IFC4.** *File › Export › IFC*, file name `L02-<your name>.ifc`, the **IFC4 Design Transfer View** setup
   (duplicate it to change options), the IFC common property sets on, plain *IFC* file type. Lesson 01's mirror task
   (step 13) has the same export in more detail.
   Export a Model to IFC: https://example.invalid/removed-link
   IFC Export Setup Options: https://example.invalid/removed-link

8. **Arcs and keys (after the export; not checked).** In the plan of +3.00, *Wall*, and on the *Draw* panel the
   *Start-End-Radius Arc*. Click a start point, "Move the cursor and click to specify the length of the chord", then
   type `300` for the radius and press Enter. Choose *Line*, hold Shift ("Forces horizontal and vertical
   constraints") and draw one straight wall. Near a corner, press Tab: it "Cycles through the available snap options".
   Press Esc twice: "(Pressing Esc twice cancels an editor or tool.)" Then delete these walls; the export above is
   what you check.
   Sketch a Start-End-Radius Arc: https://example.invalid/removed-link
   Snaps Dialog: https://example.invalid/removed-link
   About Sketching Elements: https://example.invalid/removed-link
   About Reserved Keys: https://example.invalid/removed-link

9. **Check it.** Open the tool's check page (`app/check/?lesson=02` on bim.compu.tr), check that lesson 02 is
   chosen, and choose or drop your file; or, in the repository, `node bim/lessons/02-openings-ceilings-components/check.mjs L02-yourname.ifc en`.
   The file does not leave your computer. Warnings (!) do not stop you passing.

## What the checker looks at

| Check | To pass | Most likely reason if not |
|---|---|---|
| Schema | IFC4 | another IFC version was chosen |
| Storeys | one each at 0.00 and 3.00 m (±1 cm) | wrong elevation, or the level is not a storey |
| Wall opening (warning) | exactly one opening that voids a wall and that nothing fills | it was drawn by editing the wall's profile; or it holds a door or window |
| Opening size (warning) | its body is 100 × 120 cm (±5 cm), when the body is a rectangular extrusion | the drag controls left it another size |
| Shaft and floors (warning) | at least one floor is voided by an opening | the shaft does not cross the floor; or the export takes the hole out of the floor's body instead of writing an opening |
| Shaft and ceiling (warning) | the ceiling is voided by an opening | the ceiling is not between the shaft's base and top |
| Floors | at least two IfcSlab (roof slabs not counted) | a floor is missing |
| Ceiling | exactly one IfcCovering | no ceiling, or it is hidden in the exported view |
| Ceiling kind (warning) | PredefinedType CEILING | the kind is written on the covering's type, or not at all |
| Ceiling height (warning) | lower face 260 cm above its storey (±2 cm) | *Height Offset From Level* not changed |
| Furniture | at least two IfcFurniture, at least one in each storey | a family of another category; or both placed on the same level |

Why some checks are only warnings: they depend on how a program writes its geometry, which the lesson cannot see.
BimApp default mapping table sends ceilings to IfcCovering and furniture to IfcFurniture (sources.md A6); it does not
say how a shaft or a wall opening is written, so both are warnings. A wall opening that voids the wall is the IFC4
way to write a hole in a wall (IfcOpeningElement with IfcRelVoidsElement); if your file has none, the checker says so
and still lets you pass: the pilot's first exports will show how BimApp writes it.
