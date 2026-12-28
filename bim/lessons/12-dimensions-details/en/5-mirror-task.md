---
lesson: 12-dimensions-details
kind: mirror-task
lang: en
title: "Mirror task: walls held by dimensions, every kind of dimension, and a wall detail in BimApp; then IFC4 and a PDF"
objectives: [3.3.a, 3.3.b, 3.3.c, 3.3.d, 3.5]
minutes: 60
tool: BimApp
export: [ifc, pdf]
check: [auto, self]
checker: bim/public/app/check/checks-p2a-b.js (MIRROR_12; expect.json)
---

# Mirror task: walls held by dimensions, every kind of dimension, and a wall detail in BimApp; then IFC4 and a PDF

Build the six walls of the tutorial (1-tutorial.md) in real BimApp and let dimensions place them: a locked distance, a
typed distance, equal bays. Then place the other kinds of dimension, make a dimension type, edit witness lines, and draw
a wall detail. Export IFC4 (the tool's checker reads the walls' positions) and a PDF of the plan and the detail (you check
it with the list below).

Each step says what to do and how BimApp behaves, with Vendor help page (BimApp 2026 help, opened on 28 December
2026; sources.md). This lesson is independent of Vendor; BimApp is a trademark of Vendor. Without BimApp, skip this
task; the questions are answered without the software.

## The target

| | |
|---|---|
| Wall type | `L12-WALL` (a duplicate of a basic wall type) |
| Walls | six parallel walls of this type, 6 m long; measured from the first wall's axis (wherever it stands): four equal bays of 3.5 m (14 m in all), then 1 m to the sixth; the checker reads only these relative distances |
| How they got there | drawn at 0, 3, 6, 9, 12, 13 m; wall 5–6 locked at 1 m; wall 1–5 typed to 14 m (wall 5 selected) and locked; walls 1–5 made equal with EQ |
| Dimensions | the three above; a linear one; an angular, a radial and a diameter one in the drafting view; one of type `L12-DIM`; one whose witness lines you edited |
| Drafting view | `L12 Wall detail`, 1:10: detail lines, a filled region, a masking region, a detail component, insulation |
| Exports | `L12-<your name>.ifc` (IFC4); `L12-<your name>.pdf` (the plan and the drafting view) |

## Steps

1. **Project and wall type.** A metric template. Select a basic wall type, *Edit Type*, *Duplicate*, `L12-WALL`.
   Create a New Family Type in a Project: https://example.invalid/removed-link

2. **Six walls.** In the Level 1 plan draw six separate walls of `L12-WALL` on their centre lines, from y = 0 to
   y = 6 m, at x = 0, 3, 6, 9, 12 and 13 m. Number them 1 to 6 from the left.

3. **Lock 1 m (3.3.b).** Annotate tab › Dimension › *Aligned*, references *Wall centerlines*: click wall 5, wall 6, then
   a place for the line. Select the dimension and click its lock control: the value is fixed, "preventing any
   change to the distance between its referenced components".
   Add an Aligned Dimension: https://example.invalid/removed-link
   About Locking Permanent Dimensions: https://example.invalid/removed-link

4. **Type 14 m (3.3.a).** *Aligned* from wall 1 to wall 5. Then "Select an element that the dimension references":
   select **wall 5**, click the dimension value, type 14 m in your project's length unit (14000 if it is millimetres),
   Enter. "The element moves to satisfy the new dimension requirement": wall 5 moves 2 m. Look at wall 6: it should still
   be 1 m from wall 5, since that distance is locked (this is the lesson's reasoning; the checker tests it). Lock the
   14 m dimension too.
   Change a Dimension Value: https://example.invalid/removed-link

5. **Equal bays (3.3.b).** *Aligned* across walls 1, 2, 3, 4 and 5 in turn, then a place for the line: one string of four
   segments. Select it and "Click the EQ symbol so that it no longer has a slash through it." The walls are equalised:
   3.5 m each.
   Apply an Equality Constraint: https://example.invalid/removed-link
   About Equality Constraints: https://example.invalid/removed-link

6. **Export IFC4 now.** File tab › Export › *IFC*, `L12-<your name>.ifc`, a built-in IFC4 setup. The walls are in their
   final places; the rest of the task changes only annotation.
   Export a Model to IFC: https://example.invalid/removed-link

7. **A linear dimension (3.3.a).** *Linear*: click the upper end of wall 1, then the lower end of wall 6; "press Spacebar
   to align the dimension to the vertical or horizontal axis"; place it. It reads 15 m (horizontal) or 6 m (vertical).
   Add a Linear Dimension: https://example.invalid/removed-link

8. **A dimension type (3.3.c).** Select the linear dimension, *Edit Type* (Type Properties), *Duplicate*, `L12-DIM`.
   Change *Tick Mark* and *Text Size*. *OK*. Give one of the other dimensions `L12-DIM` with the *Type Selector*.
   Dimension Type Properties: https://example.invalid/removed-link
   Properties Palette: https://example.invalid/removed-link

9. **Witness lines (3.3.d).** *Aligned* from wall 2 to wall 3, below the walls (do not lock it). Select it: Modify |
   Dimensions tab › *Edit Witness Lines*, "Click the element for which you want to add a new witness line" (wall 4), then
   click in the drawing area, Esc. Right-click the control in the middle of the witness line on wall 3 › *Delete Witness
   Line*. Right-click the one on wall 4 › *Move Witness Line*, drag it to wall 5. Left-click the control on wall 2: it
   "toggles the reference point among the centerline, the interior face" and the exterior face.
   Add a Witness Line to a Dimension: https://example.invalid/removed-link
   Delete a Witness Line: https://example.invalid/removed-link
   Move the Witness Line for Permanent Dimensions: https://example.invalid/removed-link

10. **A drafting view (3.5).** View tab › Create › *Drafting View*, name `L12 Wall detail`, scale 1:10.
    Create a Drafting View: https://example.invalid/removed-link

11. **The detail (3.5).** In it, with the Annotate tab's Detail panel:
    - *Detail Line*: two parallel lines 230 mm apart, 1 m long (the wall's faces).
      Draw Detail Lines: https://example.invalid/removed-link
    - *Region* › *Filled Region*: a rectangle between them; *Edit Type*, pick a hatch "for the Fill Pattern property";
      *Finish Edit Mode*. Select it and read its *Area*.
      Create a Filled Region: https://example.invalid/removed-link
      Work with Filled Regions: https://example.invalid/removed-link
    - *Insulation*: a line beside the wall, *Insulation Width* 100 mm; change *Insulation Bulge to Width Ratio (1/x)*.
      Work with Insulation: https://example.invalid/removed-link
    - *Component* › *Detail Component*: any one from the *Type Selector* (load a detail component family first if the
      list is empty: "load the desired detail component families into the project").
      Insert a Detail Component: https://example.invalid/removed-link
      About Detail Components: https://example.invalid/removed-link
    - *Region* › *Masking Region*: a small closed rectangle over part of the insulation, *Finish Edit Mode*.
      Add a Masking Region to a Project View: https://example.invalid/removed-link

12. **Angular, radial, diameter (3.3.a).** Still in the drafting view: two detail lines at 30° to each other from one
    point; *Angular*: click one, then the other ("a component not parallel to the first"), drag, click. A detail line
    circle (radius 100 mm): *Radial* ("Place the cursor on the arc and click"), then *Diameter*. Whether these two take a
    detail-line circle was not confirmed on a page (sources.md D): note in your self-check what happened.
    Add an Angular Dimension: https://example.invalid/removed-link
    Add a Radial Dimension: https://example.invalid/removed-link
    Add a Diameter Dimension: https://example.invalid/removed-link

13. **PDF.** File tab › Export › *PDF Export*, *Selected views/sheets*: the Level 1 plan and `L12 Wall detail`,
    combined into one file `L12-<your name>.pdf`.
    Export a PDF File: https://example.invalid/removed-link

14. **Check the IFC.** The tool's check page (`app/check/?lesson=12` on bim.compu.tr), or in the repository
    `node bim/lessons/12-dimensions-details/check.mjs L12-yourname.ifc en`. The file does not leave your computer.
    Then check the PDF with the list below.

## Self-check list for the PDF

| # | Objective | In the PDF |
|---|---|---|
| 1 | 3.3.a | an aligned string over walls 1–5; a linear dimension of 15 m (or 6 m); an angle of 30°; a radius and a diameter (or a note that BimApp refused them) |
| 2 | 3.3.b | the 1–5 string shows EQ (not the four values); the 1 m and 14 m dimensions are there |
| 3 | 3.3.c | the `L12-DIM` dimensions have another tick mark and bigger figures than the others |
| 4 | 3.3.d | the wall 2 dimension ends at wall 5 and has no witness line on wall 3; its wall 2 end is on a face, not the centre line |
| 5 | 3.5 | the drafting view shows the two lines, the hatch between them, the insulation's loops, a detail component, and a blank patch where the masking region hides the insulation |

## What the checker looks at (the IFC file)

| Check | To pass | Most likely reason if not |
|---|---|---|
| Schema | IFC4 | another IFC version |
| Walls | 6 walls of a type containing `L12-WALL` | the type not duplicated or named; a wall drawn twice |
| Parallel | all six in one direction | a wall drawn at an angle |
| Span | wall 1 to wall 5, axis to axis: 1400 cm (± 1) | the value typed with wall 1 selected, or not typed |
| Equal | the four gaps of walls 1–5 equal (± 1 cm) | EQ not clicked |
| Locked | wall 6 is 100 cm from wall 5 (± 1) | the 1 m dimension was not locked before wall 5 moved |
| Axis (warning) | each wall's axis is in the file | the export wrote no axis: positions came from the bodies |

Dimensions, the dimension type and the drafting view are not in the IFC file; the PDF shows them.
