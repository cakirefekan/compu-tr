---
lesson: 05-columns-edit
kind: mirror-task
lang: en
title: "Mirror task: the same column grid in BimApp, then IFC4"
objectives: [2.4.a, 2.4.b, 1.5.c, 1.8.a]
minutes: 45
tool: BimApp
checker: bim/public/app/check/checks-b.js (MIRROR_05; expect.json)
---

# Mirror task: the same column grid in BimApp, then IFC4

Build the grid and the six columns of the tutorial (1-tutorial.md) in real BimApp, and export IFC4. The checker tells
you what matches and what the likely reason is when something does not.

Each step says what to do and how BimApp behaves, with Vendor help page for the details (BimApp 2026 help, opened on
28 December 2026; sources.md). This lesson is independent of Vendor; BimApp is a trademark of Vendor. Without
access to BimApp, skip this task: the questions (questions.json) are answered without the software.

## The target model

| | |
|---|---|
| Levels | two storeys: ±0.00 and +3.00 m (as in lesson 01's mirror task) |
| Grids | 1, 2, 3 (vertical, 5 m apart), A and B (horizontal, 6 m apart) |
| Column type | an architectural column type named `L05-COL`, 40 × 40 cm |
| Columns | 6 of this type, one on each crossing, from ±0.00 to +3.00 |
| Rotation | the column on B/3 turned 45° about its centre; the others not turned |

## Steps

1. **Project, levels, grids.** Start from a metric template; set the two storeys and draw the five grids as in lesson
   01's mirror task (steps 1–3), with these spacings. Name the horizontal grids `A` and `B`.

2. **A column family.** Choose *Column: Architectural* (Architecture tab › Build › Column). If the Type Selector has
   no rectangular architectural column, load one: Insert tab › *Load Family*, the columns category of the library,
   a rectangular column family. Afterwards "The family type is now available to place in the project."
   Load Families: https://example.invalid/removed-link
   About the Different Kinds of Families: https://example.invalid/removed-link

3. **The type.** *Edit Type*, *Duplicate*, name `L05-COL`. Set the section to 40 × 40 cm in the family's width and
   depth parameters (their names depend on the family: look in the *Type Properties* dialog).

4. **The first column.** In the plan of the ±0.00 level, with *Column: Architectural* and the type `L05-COL`: on the
   Options Bar set the top to the +3.00 level (*Height*, then the level), keep *Room Bounding* on, and click the A/1
   crossing. In the plan view, the view's level is the column's base. Look at its properties: *Base Level*, *Base
   Offset*, *Top Level*, *Top Offset*, *Room Bounding*, *Moves With Grids*.
   Architectural Columns: https://example.invalid/removed-link
   Add a Column: https://example.invalid/removed-link
   Architectural Column Instance Properties: https://example.invalid/removed-link

5. **Copy.** Select the column, *Copy*, select *Multiple* on the contextual tab. Click the column's centre, move
   along grid A and type `5000` mm (or `500` cm, in your project's unit), Enter; again for the third. Esc. Then
   select the three columns of row A, *Copy* (without *Multiple*), and place them 6 m away, on grid B.
   About Copying Elements: https://example.invalid/removed-link
   Copy Elements with the Copy Tool: https://example.invalid/removed-link

6. **Rotate.** Select the column on B/3, *Rotate*. The centre of rotation is shown at the selection's centre, the
   column's centre here. Use the *Angle* option and type `45`, Enter (or click a start ray and type the angle).
   Rotate Elements: https://example.invalid/removed-link

7. **Move, then undo.** Select the column on A/2, *Move*, click a start point, move to the right and type 1 m,
   Enter. See it leave the crossing; then undo the move (Ctrl+Z). (Try *Constrain*: the movement stays horizontal or vertical
   to the element.) Then select grid 3 and move it 1 m to the right: the columns on it follow it, because
   *Moves With Grids* is selected ("Columns move when grid lines are moved."). Undo that move too.
   Move Elements with the Move Tool: https://example.invalid/removed-link
   Undo an Action: https://example.invalid/removed-link
   Architectural Column Instance Properties: https://example.invalid/removed-link

8. **System or loadable (not checked: an IFC file does not show it).** In the Project Browser, open *Families*: the
   column family you loaded is there with its types, `L05-COL` among them. It is a loadable family: "loadable families
   are created in external RFA files". Walls are a system family: "You do not load them into your projects from
   external files", so *Load Family* will not give you a wall family. An in-place family is made in the project for
   one unique component; you do not need one here.
   About the Different Kinds of Families: https://example.invalid/removed-link
   Load Families: https://example.invalid/removed-link

9. **Export IFC4.** *File › Export › IFC*, file `L05-<your name>.ifc`, setup **IFC4 Design Transfer View** (a copy of
   it, or the in-session setup, if you change options), *Export IFC common property sets* on. Plain *IFC* file type.
   Export a Model to IFC: https://example.invalid/removed-link
   IFC Export Setup Options: https://example.invalid/removed-link

10. **Check it.** Open the tool's check page (`app/check/?lesson=05` on bim.compu.tr), check that lesson 05 is
   chosen, and choose or drop your file; or, in the repository, `node bim/lessons/05-columns-edit/check.mjs L05-yourname.ifc en`.
   The file does not leave your computer. Warnings (!) do not stop you passing.

## What the checker looks at

| Check | To pass | Most likely reason if not |
|---|---|---|
| Schema | IFC4 | another IFC version was chosen |
| Columns | 6 IfcColumn of a type whose name contains `L05-COL` | the type was not duplicated or renamed; a copy made twice |
| Pattern | the columns' distances to each other are those of a 5 m × 6 m grid (±2 cm) | a copy dropped off a crossing; a distance typed wrong |
| Turn (warning) | exactly one column turned 45° (mod 90°) to the others | step 6 skipped; the angle typed wrong |
| Section (warning) | 40 × 40 cm | the type's width and depth not changed |
| Height (warning) | 300 cm | the top constraint not set to the +3.00 level |
| Grids (warning) | grid axes 1, 2, 3, A, B in the file, if the export writes grids | the names not changed; the export does not write grids |

Positions, turns and heights are read from each column's body (placement and profile). How BimApp writes a column's
body was not confirmed on a page (sources.md D): the turn, section and height are warnings, and the pattern becomes a
warning when the positions cannot be read.
