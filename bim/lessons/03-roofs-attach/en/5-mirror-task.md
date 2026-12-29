---
lesson: 03-roofs-attach
kind: mirror-task
lang: en
title: "Mirror task: the same gable house in BimApp, then IFC4"
objectives: [1.3.c, 1.1.c, 1.3.d]
minutes: 50
tool: BimApp
checker: bim/public/app/check/ifccheck.js (checkLesson with ../expect.json)
---

# Mirror task: the same gable house in BimApp, then IFC4

Build the house of the tutorial (1-tutorial.md) in real BimApp and export it as IFC4. The checker says what matches,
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
| Floor | on ±0.00, from the walls |
| Roof | a footprint roof on +3.00, by picking the walls; overhang 50 cm from the outer finish face; slope 30°; the two long (8 m) edges define the slope, the two short (6 m) ones do not: a gable roof |
| Attached walls | the two short walls' tops attached to the roof; the two long walls stay at +3.00 |

## Steps

1. **Project, levels, walls, floor.** As in lesson 02's mirror task: a metric template, levels at ±0.00 and +3.00, four
   basic walls drawn with the rectangle tool from ±0.00 to +3.00, a floor on ±0.00 by picking the walls. For the
   floor, before picking, select *Extend into wall (to core)* on the Options Bar: "select Extend into wall (to core) to measure the offset from the wall's core." (Our reading, not on the
   page: with the offset 0 the floor's edges should lie on the walls' core faces.) The checker counts the floor only,
   so either edge is accepted.
   Place a Wall: https://example.invalid/removed-link
   Create a Floor: https://example.invalid/removed-link

2. **Roof by footprint.** Open a floor plan (the page asks for "a floor plan view or a reflected ceiling plan
   view"). *Roof by Footprint* (Architecture tab, Build panel, *Roof* drop-down). With *Pick Walls*, before picking set
   the *Overhang* to 500 mm and leave *Extend to wall core* cleared; pick the four walls so that they make a closed
   loop. (Vendor tutorial sets the slope on the Options Bar too: "On the Options Bar, for Overhang, enter 600, and
   select Defines slope."; select it there before picking, then step 3 clears it on the short lines.) Whether the walls of ±0.00 can be picked in the +3.00 plan is not on the page: if they cannot, work in the
   ±0.00 plan; there BimApp offers to move the roof to a higher level: accept +3.00.
   Create a Roof by Footprint: https://example.invalid/removed-link
   Part 5: Create a Roof: https://example.invalid/removed-link

3. **Gable edges.** Still in sketch mode, select each boundary line in turn. In the Properties palette, make sure
   *Defines Roof Slope* is selected on the two long lines, and clear it on the two short ones (the 6 m ones). Then *Finish
   Edit Mode* and open a
   3D view: two slopes and two gables. Select the roof: *Base Level* is +3.00; set its *Slope* to 30° (it sets every
   slope-defining line).
   Roof Boundary Line Properties: https://example.invalid/removed-link
   Roof Instance Properties: https://example.invalid/removed-link

4. **Attach the gable walls.** Select the two short walls, *Attach Top/Base* (Modify | Walls tab), *Top*, then pick
   the roof. Their tops follow the roof's underside; in their properties *Top is Attached* shows it. Try *Detach
   Top/Base* on one of them and attach it again.
   Attach Walls to Other Elements: https://example.invalid/removed-link
   Wall Instance Properties: https://example.invalid/removed-link

5. **Export IFC4.** *File › Export › IFC*, file name `L03-<your name>.ifc`, the **IFC4 Design Transfer View** setup
   (duplicate it to change options), the IFC common property sets on, plain *IFC* file type.
   Export a Model to IFC: https://example.invalid/removed-link
   IFC Export Setup Options: https://example.invalid/removed-link

6. **Check it.** Open the tool's check page (`app/check/?lesson=03` on bim.compu.tr), check that lesson 03 is
   chosen, and choose or drop your file; or, in the repository, `node bim/lessons/03-roofs-attach/check.mjs L03-yourname.ifc en`.
   The file does not leave your computer. Warnings (!) do not stop you passing.

## What the checker looks at

| Check | To pass | Most likely reason if not |
|---|---|---|
| Schema | IFC4 | another IFC version was chosen |
| Storeys | one each at 0.00 and 3.00 m (±1 cm) | wrong elevation, or the level is not a storey |
| Floor | at least one IfcSlab that is not part of the roof | no floor |
| Roof | exactly one IfcRoof | the roof was made in pieces, or not exported |
| Roof form (warning) | PredefinedType GABLE_ROOF | the short edges still define a slope (a hip roof); or the export does not write the form |
| Pitch (warning) | PitchAngle 30° (±0.5°) on the roof or its slabs | another slope; or the common property sets are off |
| Walls under the roof | two walls 300 cm high (±2 cm), two between 400 and 560 cm | the gable walls were not attached (all four 300 cm); or the long walls were attached too |

The walls' heights are read from a Height quantity, or from the wall's body (an extrusion, or the points of a
boundary representation). Why the band for the gable walls is wide: how high the underside of the roof is above the
walls depends on where the program puts the roof's base relative to the wall (its plate) and on the roof's thickness;
this tool's own export gives 486 cm. The long walls must stay at 300 cm; attached, they would rise a little (this tool:
312 cm) and fail.
