---
lesson: 15-capstone
kind: mirror-task
lang: en
title: "Capstone: one small house in BimApp from levels to a sheet set, checked as IFC4, a schedule and a PDF"
objectives: [2.1.a, 1.5.a, 1.5.b, 2.4.c, 1.1.a, 1.1.b, 1.3.a, 1.3.d, 2.4.a, 1.2.a, 1.2.b, 1.7.a, 1.3.b, 1.4, 1.3.c, 1.1.c, 2.2.b, 2.2.g, 2.3.a, 3.1.a, 3.2.a, 3.2.c, 3.2.d, 3.3.a, 3.4.a, 3.4.b, 3.6.a, 3.6.b]
minutes: 180
tool: BimApp
export: [ifc, txt, pdf]
check: [auto, auto, auto]
checker: bim/public/app/check/checks-p2b.js (MIRROR_15; expect.json)
---

# Capstone: one small house in BimApp from levels to a sheet set, checked as IFC4, a schedule and a PDF

One house, done once from start to finish in real BimApp: levels and grids, walls, a floor, doors and a window, a room,
a ceiling, furniture, a gable roof with its walls attached (modeling); a section, a crop and a scale (display); a note,
tags and numbers, a dimension, a door schedule, two sheets with a filled-in title block (documentation). At the end you
export three files and the tool's checker reads all three.

Every step is a step you already did in an earlier lesson's mirror task; the step names that lesson and its step, and
the Vendor help page for it is in that lesson's file and its sources.md (BimApp 2026 help, opened on 28 December
2026). Nothing here is new behaviour: if a step is unclear, open the lesson it names. This lesson is independent of
Vendor; BimApp is a trademark of Vendor. Without BimApp, rehearse the same house in bim.compu.tr with the tutorials of
lessons 01, 02, 03, 09–14.

## The target

| | |
|---|---|
| Levels | ±0.00 and +3.00 m |
| Grids | 1 and 2, 8 m apart; A and B, 6 m apart |
| Wall type | `L15-EXT`, a duplicate of a basic wall type |
| Walls | four walls of `L15-EXT` on the grid lines (centre lines), from ±0.00 to +3.00 |
| Floor | on ±0.00, by picking the walls |
| Doors | type `L15-D90` (900 × 2100 mm) in the south wall, `L15-D80` (800 × 2100 mm) in the north wall, both duplicates of a single door type; marks `D-01` (the L15-D90) and `D-02` (the L15-D80) typed in their tags |
| Window | 1200 × 1200 mm in the east wall |
| Room | `Living`, with a room tag |
| Ceiling | automatic, in the room, its lower face 260 cm above ±0.00 |
| Furniture | a table on ±0.00 and another piece of furniture on +3.00 |
| Roof | by footprint on +3.00, overhang 50 cm, slope 30°, the two 8 m edges define the slope (a gable roof); the two short walls' tops attached to it |
| Views | the ground plan at 1 : 100, cropped to the house; a section across the house; the text note `L15 NOTE` and an aligned dimension of the south wall in the plan |
| Schedule | `L15 Doors`: *Mark*, *Family and Type*; itemized, sorted by *Mark* |
| Sheets | `A101` "Ground floor" (the plan and the door schedule) and `A102` "Section" (the section), A3 title block; Client Name `L15 Client`, Project Number `L15-001`; Drawn By your initials on both |
| Exports | `L15-<your name>.ifc` (IFC4), `L15-doors-<your name>.txt`, `L15-sheets-<your name>.pdf` (both sheets in one file) |

## Steps

### Modeling

1. **Project, levels (2.1.a).** A metric template; two levels at ±0.00 and +3.00 m. Lesson 01, steps 1–2.
2. **Grids (1.5.a, 1.5.b).** In the ±0.00 plan, grids 1 and 2 (8 m apart) and A and B (6 m apart), renamed in their
   bubbles. Lesson 01, step 3.
3. **The wall type (2.4.c).** *Edit Type*, *Duplicate*, `L15-EXT` (keep or change its layers). Lesson 01, step 4.
4. **Walls (1.1.a, 1.1.b).** Four walls of `L15-EXT` on the grid lines, location line on the wall's centre line, from
   ±0.00 to +3.00. Lesson 01, step 5 (or the rectangle tool, lesson 02, step 1).
5. **Floor (1.3.a, 1.3.d).** On ±0.00 by *Pick Walls*. Lesson 01, step 6.
6. **Doors and window (2.4.a, 1.2.a, 1.2.b).** Load a single door family if needed, duplicate two types, set their
   widths, place `L15-D90` in the south wall and `L15-D80` in the north wall; a 1200 × 1200 mm window type in the
   east wall. Lesson 01, steps 7–8; lesson 13, step 1 (two door types).
7. **Room (1.7.a).** A room inside the walls, named `Living`. Lesson 01, step 9.
8. **Ceiling (1.3.b).** In the ±0.00 reflected ceiling plan, an automatic ceiling in the room, *Height Offset From
   Level* 260 cm. Lesson 02, step 5.
9. **Furniture (1.4).** A table on ±0.00 and another furniture family on +3.00 (furniture category). Lesson 02, step 6.
10. **Roof (1.3.c, 1.3.d).** *Roof by Footprint*, *Pick Walls*, overhang 500 mm; the two short boundary lines do not
    define the slope; slope 30°. Lesson 03, steps 2–3.
11. **Attach (1.1.c).** The two short walls' tops attached to the roof. Lesson 03, step 4.

### Display

12. **A section (2.2.b).** Across the house. Lesson 09, step 3.
13. **Crop and scale (2.2.g, 2.3.a).** In the ground plan: *Crop View* on, the crop region round the house; *View Scale*
    1 : 100. Lesson 09, step 9; lesson 10, step 2.

### Documentation

14. **A note, tags, numbers (3.1.a, 3.2.a, 3.2.c, 3.2.d).** In the ground plan: a text note `L15 NOTE`; *Tag by
    Category* on both doors; a room tag on the room; type `D-01` and `D-02` into the door tags. Lesson 11, steps 3, 8
    and 9.
15. **A dimension (3.3.a).** An aligned dimension along the south wall, grid to grid (8000 mm). Lesson 12, step 4
    (without typing a new value).
16. **The door schedule (3.4.a, 3.4.b).** `L15 Doors`: fields *Mark* and *Family and Type*, sorted by *Mark*,
    *Itemize every instance* on. Lesson 13, steps 2, 3 and 6.
17. **Sheets and title block (3.6.a, 3.6.b).** Two sheets with an A3 title block, `A101` "Ground floor" and `A102`
    "Section"; Project Information Client Name `L15 Client`, Project Number `L15-001`; Drawn By on both sheets; the
    ground plan and `L15 Doors` on A101, the section on A102; adjust the plan's view title (Title on Sheet `L15
    PLAN`). Lesson 14, steps 1–3 and 5.

### Export and check

18. **IFC4.** *File › Export › IFC*, an IFC4 setup (lesson 01, step 13): `L15-<your name>.ifc`.
19. **The schedule as text.** With `L15 Doors` open: File › Export › Reports › *Schedule*, one header row, tab,
    double quote (lesson 13, step 8): `L15-doors-<your name>.txt`.
20. **The sheets as one PDF.** File › Export › *PDF*, *Selected views/sheets* A101 and A102, A3 landscape, combined in
    one file (lesson 14, step 9): `L15-sheets-<your name>.pdf`.
21. **Check.** The tool's check page (`app/check/?lesson=15` on bim.compu.tr): drop each of the three files in turn;
    or, in the repository, `node bim/lessons/15-capstone/check.mjs <file> en`. The files do not leave your computer.
    Warnings (!) do not stop you passing. Then go through the self-check list with the PDF open.

## Self-check list for the PDF

| # | Objectives | In the PDF |
|---|---|---|
| 1 | 1.5.a, 1.5.b | the plan shows grids 1, 2, A and B with those names in their bubbles |
| 2 | 1.2.a, 3.2.a, 3.2.d | the door tags read `D-01` (south) and `D-02` (north) |
| 3 | 1.7.a, 3.2.c | the room has one room tag |
| 4 | 3.1.a, 3.3.a | `L15 NOTE` and an 8000 mm dimension along the south wall |
| 5 | 2.2.g, 2.3.a | the plan is cropped to the house and its title says 1 : 100 |
| 6 | 2.2.b, 1.3.c | A102 shows the section, with the roof cut in it |
| 7 | 3.4.a | A101 holds the door schedule with two rows, D-01 and D-02 |
| 8 | 3.6.a | the plan's title reads `L15 PLAN` |
| 9 | 3.6.b | both title blocks show `L15 Client` and `L15-001` (where the title block shows them) and your initials as Drawn By |

## What the checker looks at

| File | Check | To pass | Most likely reason if not |
|---|---|---|---|
| IFC | schema, storeys | IFC4; storeys at 0 and 3 m | another IFC version; a level not exported as a storey |
| IFC | floors | at least one floor (roof slabs not counted) | the floor missing |
| IFC | ceiling | one IfcCovering, its lower face 260 cm above its storey (kind and height: warnings) | no ceiling; another height offset |
| IFC | furniture | at least two IfcFurniture, one on each storey | a family of another category; both on one level |
| IFC | roof | one IfcRoof; GABLE_ROOF and 30° (warnings) | a roof made of two roofs; all four edges slope-defining |
| IFC | attached walls | two walls 300 cm high, two rising to the roof (400–560 cm) | the short walls not attached; the long walls attached too |
| TXT | rows, values, order | `D-01` is `L15-D90`, `D-02` is `L15-D80`, in that order | marks not typed; types swapped; not sorted by Mark |
| PDF | pages, size | 2 pages (error); 420 × 297 mm each (warning) | the sheets not combined; another paper |
