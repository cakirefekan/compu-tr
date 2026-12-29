---
lesson: 06-stairs-ramps-railings
kind: mirror-task
lang: en
title: "Mirror task: the same stair, ramp and railings in BimApp, then IFC4"
objectives: [1.6.a, 1.6.b, 1.6.c]
minutes: 50
tool: BimApp
checker: bim/public/app/check/checks-b.js (MIRROR_06; expect.json)
---

# Mirror task: the same stair, ramp and railings in BimApp, then IFC4

Build the stair, the ramp and the five railings of the tutorial (1-tutorial.md) in real BimApp, and export IFC4.

Each step says what to do and how BimApp behaves, with Vendor help page (BimApp 2026 help, opened on 28 December
2026; sources.md). This lesson is independent of Vendor; BimApp is a trademark of Vendor. Without BimApp, skip this
task; the questions are answered without the software.

## The target model

| | |
|---|---|
| Levels | two storeys: ±0.00 and +3.00 m |
| Stair | one straight run from ±0.00 to +3.00; 17 risers (17.65 cm), treads 28 cm, run width 120 cm; no landing |
| Ramp | one straight run, 120 cm wide, 600 cm long, from ±0.00 rising 50 cm (top level ±0.00, top offset 50 cm); slope 1/12 |
| Railing type | named `L06-RAIL`, railing height 100 cm |
| Railings | one on each side of the stair, one on each side of the ramp, one sketched on +3.00 around the top of the stair |

## Steps

1. **Project and levels.** A metric template; two storeys at ±0.00 and +3.00 (as in lesson 01's mirror task).

2. **Stair type.** Choose the *Stair* tool; in the Type Selector pick a stair type, *Edit Type*, and set *Maximum
   Riser Height* to 18 cm and *Minimum Tread Depth* to 28 cm (duplicate the type first if you want to keep the
   original).
   Stair Component Type Properties: https://example.invalid/removed-link

3. **The run.** In the plan of ±0.00: *Run* component, *Straight* tool; Options Bar *Location Line* `Run: Center`,
   *Actual Run Width* 120 cm. On the *Tools* palette open *Railing* and choose **None**: you will place the railings
   yourself in step 6. In the Properties palette set *Desired Number of Risers* to 17 and *Actual Tread Depth* to 28
   cm. Click the start point, move along the run until all risers are created, click the end; *Finish Edit Mode*.
   Check that *Actual Riser Height* reads 17.65 cm (read-only).
   Select the Run Component Tool and Specify Options: https://example.invalid/removed-link
   Create a Straight Run: https://example.invalid/removed-link
   Stair Component Instance Properties: https://example.invalid/removed-link
   Specify the Railing for a New Stair: https://example.invalid/removed-link

4. **A landing from two runs (optional, not checked).** Practise on a second stair, away from the first, and delete
   it when you are done: step 3's stair stays as it is. Choose *Stair* again and, in an empty part of the plan, draw
   the run as two runs in line: with *Automatic Landing* on ("Automatic Landing is selected by default"), BimApp puts a
   landing between them. *Finish Edit Mode*, look at it in 3D, then select this practice stair and delete it. Choose
   *Stair* once more, clear *Automatic Landing* and draw the two runs again, in the same stair editing session. Then
   make the landing yourself: on the *Components* panel *Landing*, in the *Draw* gallery "click (Pick Two Runs)",
   select the first run, then the second: "The landing is created automatically to connect the 2 runs." The runs must
   have been "created in the same stair assembly editing session". *Finish Edit Mode*, look at it in 3D, then delete
   this second practice stair too: the checked model has one stair, step 3's, with no landing.
   Create a Landing Component by Picking Two Runs: https://example.invalid/removed-link

5. **The ramp.** *Ramp* tool; in the ramp's type set *Ramp Max Slope (1/x)* to 12 (duplicate the type if you like);
   in its properties set *Width* 120 cm, *Top Level* the ±0.00 level and *Top Offset* 50 cm (Vendor tip: the
   default top may make the ramp too long). Sketch the run with *Line*, 600 cm, beside the stair; *Finish Edit Mode*.
   Then look at the other way (optional, not checked): the page says "For more control when designing ramps, sketch
   the run of the ramp using the Boundary and Riser tools" and "After creating a ramp, you can edit its boundaries".
   Select the ramp and find where its boundary is edited; the page gives no steps for those tools, so change nothing.
   Add a Ramp: https://example.invalid/removed-link
   Ramp Instance Properties: https://example.invalid/removed-link
   Ramp Type Properties: https://example.invalid/removed-link

6. **The railing type and the hosted railings.** Railing drop-down › *Place on Stair/Ramp*. In the Type Selector pick
   a railing type, *Edit Type*, *Duplicate*, name `L06-RAIL`, *Railing Height* 100 cm. For the stair, choose
   *Treads* on the *Position* panel. Select the stair as the host; then the ramp. Look in 3D: there should be a
   railing on each side of each. (How many railing objects BimApp makes per host was not confirmed on a page; the
   checker accepts the count with a warning when it differs.)
   Railings: https://example.invalid/removed-link
   Place a Railing on a Stair/Ramp: https://example.invalid/removed-link
   Railing System Type Properties: https://example.invalid/removed-link

7. **The sketched railing, then its path.** In the plan of +3.00: Railing drop-down › *Sketch Path*, type
   `L06-RAIL`. Sketch three lines around the top end of the stair (as in the tutorial's step 7) and *Finish Edit
   Mode*. Then select it, *Edit Path*, lengthen the last line by 1 m, finish.
   Create a Railing by Sketching: https://example.invalid/removed-link
   Modify a Railing: https://example.invalid/removed-link

8. **Export IFC4.** *File › Export › IFC*, `L06-<your name>.ifc`, **IFC4 Design Transfer View**, *Export IFC common
   property sets* on, plain *IFC*.
   Export a Model to IFC: https://example.invalid/removed-link
   IFC Export Setup Options: https://example.invalid/removed-link

9. **Check it.** Open the tool's check page (`app/check/?lesson=06` on bim.compu.tr), check that lesson 06 is
   chosen, and choose or drop your file; or, in the repository, `node bim/lessons/06-stairs-ramps-railings/check.mjs L06-yourname.ifc en`.
   The file does not leave your computer. Warnings (!) do not stop you passing.

## What the checker looks at

| Check | To pass | Most likely reason if not |
|---|---|---|
| Schema | IFC4 | another IFC version |
| Stair | exactly 1 IfcStair (with or without its flights and landings) | a second stair; the stair not exported |
| Risers | NumberOfRiser = 17 (Pset_StairCommon, on the stair or its flight); a warning if the set is missing | desired risers or maximum riser height not set |
| Stair rise (warning) | the body spans 300 cm (or one riser less, to the last tread) | the top level is not +3.00 |
| Ramp | exactly 1 IfcRamp | none, or two |
| Ramp rise (warning) | the ramp's top 50 cm above ±0.00 (±3 cm) | top level or top offset not changed |
| Railings | 5 IfcRailing of a type containing `L06-RAIL` (an error below 3, a warning at 3 or 4) | the type not duplicated or named; a side missing |
| Railing height (warning) | Pset_RailingCommon Height = 100 cm | the type's railing height changed |
