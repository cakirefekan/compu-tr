---
lesson: 08-modify-tools
kind: mirror-task
lang: en
title: "Mirror task: the same edits in BimApp, then IFC4"
objectives: [1.8.b, 1.8.c, 1.8.d, 1.8.e, 1.8.f, 1.8.g, 1.8.h]
minutes: 60
tool: BimApp
export: ifc
check: auto
checker: bim/public/app/check/checks-p2a-a.js (MIRROR_08; expect.json)
---

# Mirror task: the same edits in BimApp, then IFC4

Build the tutorial's model (1-tutorial.md) in real BimApp, with BimApp modify tools, and export IFC4. The checker
measures the walls and columns in the file and says what does not match, and why it probably does not.

Each step says what to do and how BimApp behaves, with Vendor help page (BimApp 2026 help, opened on 28 December
2026; sources.md). This lesson is independent of Vendor; BimApp is a trademark of Vendor. Without access to BimApp,
skip this task: the questions (questions.json) are answered without the software.

Positions are centre lines in cm, measured from the corner of grids 1 and A. Draw the walls with their location line
at the wall centreline.

## The target model

| | |
|---|---|
| Levels | two storeys: ±0.00 and +3.00 m |
| Grids | 1, 2, 3 at x = 0, 5, 10 m; A, B at y = 0, 6 m |
| Wall type | a basic wall type named `L08-WALL` (any thickness) |
| Rectangle | four walls along the grids, meeting at the corners; the bottom one split with a 2 cm gap, the right one split at its middle |
| Inner walls | one on grid 2 from wall A to wall B; a copy 2 m to its right, from y = 1.5 m to wall B |
| Mirrored wing | a column of type `L08-MIR` turned 30° and an arm wall 3 m long, mirrored about y = 3 m |
| Arrays | 5 columns of type `L08-LIN`, 3 m apart; 6 columns of type `L08-RAD` on a circle of radius 2 m |
| Scaled wall | a 3 m wall scaled by 2 about its start: 6 m |
| Upper level | the two inner walls pasted to the +3.00 level, same plan position |

## Steps

1. **Project, levels, grids, wall type.** A metric template; storeys at ±0.00 and +3.00; the five grids (lesson 05's
   mirror task, steps 1). Select a basic wall, *Edit Type*, *Duplicate*, name `L08-WALL`. Base constraint the ±0.00
   level, top constraint the +3.00 level.

2. **Trim/extend to corner.** Draw the four walls of the rectangle each stopping 50 cm short of the corners (as in
   tutorial step 2). *Trim/Extend to Corner* (Modify tab), then for each corner click both walls, "make sure you
   click the part of the element to be retained."
   Trim and Extend Elements: https://example.invalid/removed-link

3. **Align.** Draw the inner wall from (480, 150) to (480, 450). *Align*: first "Select the reference element (the
   element to align other elements to)": grid 2; then the wall's centre line (the *Prefer* option chooses wall centerlines). The wall moves onto grid 2. Try *Lock* once (not checked: the IFC file does not show it).
   Align Elements: https://example.invalid/removed-link

4. **Offset, then trim/extend single and multiple.** Select the inner wall, *Offset*, *Numerical*, Offset `2000` mm
   (a positive value), *Copy* on the Options Bar, the cursor to the right of the wall, click. Then *Trim/Extend
   Multiple Elements*: the top wall as the boundary, then the inner wall and its copy. Then *Trim/Extend Single
   Element*: the bottom wall, then the inner wall only. The copy keeps its lower end at y = 1.5 m.
   Move or Copy Elements with the Offset Tool: https://example.invalid/removed-link

5. **Mirror.** Duplicate an architectural column type as `L08-MIR`; place one at (1250, 150) and rotate it 30°
   (lesson 05). Draw an arm wall (1100, 100) → (1400, 100), not joined to the building. Select both, *Mirror - Draw
   Axis*, draw the axis from (1100, 300) to (1400, 300), keep *Copy* selected (clear it only to move instead). Look at
   *Copy* before you click: "Settings used for tools from the Modify tab of the ribbon are remembered"
   between sessions, so it shows the last choice made, perhaps by someone else. Or draw
   a reference plane on y = 3 m and use *Mirror - Pick Axis*: you "pick only a line or a reference plane that the
   cursor can snap to."
   Mirror Elements: https://example.invalid/removed-link
   Remember Modify Tools Settings: https://example.invalid/removed-link

6. **Split.** *Split Element*: click the right wall at y = 3 m. *Split with Gap*: on the Options Bar set *Joint Gap*
   to 20 mm, click the bottom wall at x = 2.5 m. "The element splits into 2 independent elements."
   About Splitting Elements: https://example.invalid/removed-link
   Split Elements with a Defined Gap: https://example.invalid/removed-link

7. **Arrays.** Duplicate column types `L08-LIN` and `L08-RAD`. Place an `L08-LIN` column at (0, −200); select it,
   *Array*, *Linear*, clear *Group And Associate*, *Move To: 2nd*, a Number that gives five columns, click its centre,
   move right and type 3000 mm, Enter. Count the columns: there must be 5 in all (Number "Specifies the total number
   of copies (of the selected elements) in the array."; whether that includes the original, see for yourself and
   undo if needed). Place an `L08-RAD` column at (−300, 300); *Array*, *Radial*, drag the centre of rotation to
   (−500, 300), Angle 60, *Move To: 2nd*, six columns in all.
   Create a Linear Array: https://example.invalid/removed-link
   Create a Radial Array: https://example.invalid/removed-link

8. **Scale.** Draw a wall (200, 900) → (500, 900). Select it, *Scale*, *Numerical*, scale factor 2, click its start
   point as the origin: "the element increases to be twice its original size."
   About Resizing and Scaling Elements: https://example.invalid/removed-link
   Scale Numerically: https://example.invalid/removed-link

9. **Pin (not checked: an IFC file does not carry pins).** Select the left wall, *Pin*. Try to move it ("When you pin
   a modeling element, it cannot be moved."), try to delete it and read the warning, then cancel.
   Use Pins to Lock Elements in Place: https://example.invalid/removed-link

10. **Paste aligned to selected levels.** Select the two inner walls, *Copy to Clipboard*, then *Paste* › *Aligned to
    Selected Levels*, choose the +3.00 level by name.
    Paste Aligned Elements: https://example.invalid/removed-link

11. **Export IFC4.** *File › Export › IFC*, file `L08-<your name>.ifc`, setup **IFC4 Design Transfer View**, plain
    *IFC* file type.
    Export a Model to IFC: https://example.invalid/removed-link

12. **Check it.** The tool's check page, `app/check/?lesson=08`, or `node bim/lessons/08-modify-tools/check.mjs
    L08-yourname.ifc en`. The file does not leave your computer. Warnings (!) do not stop you passing.

## What the checker looks at

| Check | To pass | Most likely reason if not |
|---|---|---|
| Schema, storeys | IFC4; storeys at ±0.00 and +3.00 | another IFC version; a level not a storey |
| Wall type | walls of a type whose name contains `L08-WALL` | the type not duplicated or renamed |
| Walls per storey | 11 on the lower storey, 2 on the upper | a split or a copy missing; pasted to the same level |
| Corners | the four sides meet at the corners (±15 cm at a join) | a corner not trimmed/extended; the wrong part clicked |
| Inner wall | on grid 2, from wall A to wall B | not aligned; not extended to both walls |
| Offset copy | 2 m to the right, from y = 1.5 m to wall B | offset to the wrong side; copy off; not extended |
| Gap, split | the bottom wall in two pieces 2 cm apart; the right wall in two touching pieces | gap value; split with a gap where none was wanted |
| Mirror | two `L08-MIR` columns and two 3 m arms symmetric about y = 3 m; turns 30° and 60° mod 90 (warning) | the axis elsewhere; copied instead of mirrored |
| Arrays | 5 `L08-LIN` 3 m apart in a line; 6 `L08-RAD` 2 m from their centre, 60° apart | the Number; the centre of rotation not moved |
| Scaled | the wall above the building is 6 m | factor or origin |
| Pasted (warning) | the upper walls stand where the lower inner walls are | pasted somewhere else |

A wall is read from its *Axis* representation when the file has one (IFC4 IfcWall: "a two-dimensional open curve",
sources.md C101), else from its body's outline in plan. How BimApp writes walls and columns to IFC4 was not confirmed
on a page (sources.md D): when a body cannot be read, its checks become warnings.
