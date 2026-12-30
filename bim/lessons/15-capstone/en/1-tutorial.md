---
lesson: 15-capstone
kind: tutorial
lang: en
title: "Level 1 final task: one small house from levels to a sheet set, checked as IFC4, a schedule and a PDF"
objectives: [K09.a, K05.a, K05.b, K12.c, K01.a, K01.b, K03.a, K03.d, K12.a, K02.a, K02.b, K07.a, K03.b, K04, K03.c, K01.c, K10.b, K10.g, K11.a, K13.a, K14.a, K14.c, K14.d, K15.a, K16.a, K16.b, K18.a, K18.b]
terms: [grid, wall, floor, roof, door, window, room, section, schedule, sheet, dimension, ifc]
minutes: 180
tool: bim.compu.tr
export: [ifc, txt, pdf]
check: [auto, auto, auto]
checker: bim/public/app/check/checks-p2b.js (TASK_15)
---

# Level 1 final task: one small house from levels to a sheet set, checked as IFC4, a schedule and a PDF

One house, done once from start to finish: levels and grids, walls, a floor, doors and a window, a room, a ceiling,
furniture, a gable roof with its walls attached (modelling); a section, a crop and a scale (display); a note, tags and
numbers, a dimension, a door schedule, two sheets with a filled-in title block (documentation). At the end you export
three files, and the lesson file check reads all three.

Every step is one you already did in an earlier lesson; each names that lesson and its step. Nothing here is new: if a
step is unclear, open the lesson it names and do it there first. Work without hurrying; the point is to see the whole
chain hold together, from a level to a printed sheet.

You need: a browser tab with bim.compu.tr. Time: about 3 hours, with breaks (**File menu** › **Save to file** before each break).

## The target

| | |
|---|---|
| Levels | Level 0 at 0 and Level 1 at 300 cm |
| Grids | 1 and 2, 800 cm apart; A and B, 600 cm apart |
| Wall type | `L15-EXT`, a duplicate of **Basic wall: Brick 19 + plaster 2+2** |
| Walls | four walls of `L15-EXT` on the grid lines (centre lines), from Level 0 to Level 1 |
| Floor | on Level 0, from the walls |
| Doors | type `L15-D90` (a duplicate of **Single door: 90 × 210 cm**) in the south wall, `L15-D80` (of **80 × 210 cm**) in the north wall; marks `D-01` (the L15-D90) and `D-02` (the L15-D80), typed into their tags |
| Window | **Fixed window: 120 × 150 cm** in the east wall |
| Room | `Living`, with a room tag |
| Ceiling | from the room, its lower face 260 cm above Level 0 |
| Furniture | a table on Level 0 and a box on Level 1 |
| Roof | from the walls, slope 30°, overhang 50 cm; the two short (600 cm) edges do not define a slope: a gable roof; the two short walls' tops attached to it |
| Views | the Level 0 plan at 1:100, cropped to the house; a section across the house; the note `L15 NOTE` and an aligned dimension from grid 1 to grid 2 in the plan |
| Schedule | `L15 Doors`: Mark and Family and type, every instance on its own row, sorted by Mark |
| Sheets | `A101` "Ground floor" (the plan and the door schedule) and `A102` "Section" (the section), A3 landscape; Client name `L15 Client`, Project number `L15-001`; Drawn by your initials on both |
| Exports | the IFC4 model, the door schedule as text, both sheets as one PDF |

## Modelling

1. **Project, levels (K09.a).** **File menu** › **New project**; then **File menu** › **Project information…**: **Project name** `L15 House`, **Length unit** **cm**, **OK**. **Levels and grids**: the project has Level 0 at 0 and Level 1 at 300. Lesson 01, steps 1–2.
2. **Grids (K05.a, K05.b).** In the **Level 0** plan, **Grid**: two vertical grids at x = 0 and x = 800, two horizontal
   ones at y = 0 and y = 600. Name the horizontal ones `A` (y = 0) and `B` (y = 600) in their **Name**. Lesson 01,
   step 3.
3. **The wall type (K12.c).** In the Project panel, under **Families and types** › **Wall**, press **…** next to **Brick 19 + plaster 2+2**:
   **Duplicate**, name `L15-EXT`, **OK**, **Apply** (keep its layers). Lesson 01, step 4.
4. **Walls (K01.a, K01.b).** **Wall**, the **Line** mode, **Basic wall: L15-EXT**. Click the grid crossings A/1 → B/1 →
   B/2 → A/2 → A/1. Select a wall: **Location line** is the wall's centre, **Base level** Level 0, **Top level** Level 1.
   Lesson 01, step 5.
5. **Floor (K03.a, K03.d).** **Floor**, the **From walls** mode: click one of the walls. Lesson 01, step 6.
6. **Doors and window (K12.a, K02.a, K02.b).** In the Project panel, under **Families and types** › **Door**, press **…** next to **90 × 210 cm**
   of **Single door**: **Duplicate**, `L15-D90`. Next to **80 × 210 cm**: **Duplicate**, `L15-D80`. Choose **Door**:
   one `L15-D90` in the south wall (grid A) near x = 400, one `L15-D80` in the north wall (grid B) near x = 200.
   **Window**, **Fixed window: 120 × 150 cm**, in the east wall (grid 2); read its **Sill height** in its instance
   parameters. Lesson 01, step 7; lesson 13, step 2 (two door types).
7. **Room (K07.a).** **Room**, clear **Tag on placement**, click inside the walls; **Name** `Living`. Lesson 01,
   step 8.
8. **Ceiling (K03.b).** In the **Level 0** plan, **Ceiling**, the **From a room (click)** mode, **Ceiling: Suspended
   2**; click inside the room. Select it: **Height above level** 260. Lesson 02, step 5.
9. **Furniture (K04).** **Component**, **Table: 160 × 80 cm**, click inside the room. In the Project panel, under
   **Load from library…**, click **Component: Box**; in the **Level 1** plan place a **Box: 60 × 60 cm**. Lesson 02, step 6.
10. **Roof (K03.c, K03.d).** In the **Level 0** plan, **Roof**, the **From walls** mode, **Roof: Timber 20**; above the
    plan **Slope** 30 and **Overhang** 50; click a wall. Select the roof and, in its **Shape** group, clear **Defines
    slope** on the two short edges (east and west). In **3D**: a gable roof. Lesson 03, steps 2–3.
11. **Attach (K01.c).** Select the east and the west wall; in the **Constraints** group set **Top attached to** to the
    roof. The north and south walls stay at 300 cm. Lesson 03, step 4.

## Display

12. **A section (K10.b).** In the **Level 0** plan, **Section**: click (400, −200), then (400, 800). **Section 1** opens in its own tab:
    the roof is cut, the gable walls rise to it. Lesson 09, step 3.
13. **Crop and scale (K10.g, K11.a).** Open **Level 0**. With nothing selected, check **Scale** 1:100. In the view
    view chip, tick **Crop** and **Region**; click the box's edge and drag its corners in until it frames the house with a
    little margin. Lesson 09, step 8; lesson 10, step 1.

## Documentation

14. **A note, tags, numbers (K13.a, K14.a, K14.c, K14.d).** In **Level 0**: **Text ▸ click**, type `L15 NOTE` in the
    strip's **Text** box and click inside the house. **Tag**, click each door. **Room tag**, click in the room.
    Double-click the south door's tag: **The tag's values**, **Mark** `D-01`, **OK**; the north door's: `D-02`.
    Lesson 11, steps 2, 4, 6 and 7.
15. **A dimension (K15.a).** **Dimension ▸ aligned**: click grid 1, then grid 2, and place the line below the house.
    It reads 800; do not type a new value. Lesson 12, step 2.
16. **The door schedule (K16.a, K16.b).** **Schedules** › **New schedule…**, **Category** **Door**, **Name**
    `L15 Doors`, **OK**. **Edit schedule…**: under **Fields** keep **Mark** and **Family and type** only; under **Sort /
    group**, **Add a sort level**, **sort by** **Mark**; leave **Itemize every instance** ticked. Two rows: D-01
    L15-D90, D-02 L15-D80. Lesson 13, steps 4 and 6.
17. **Sheets and title block (K18.a, K18.b).** **Project information**: **Client name** `L15 Client`, **Project
    number** `L15-001`, **OK**. **New sheet**: **A3 landscape**, **View to put on it** **None (Place view… later)**, **Sheet number** `A101`, **Sheet name** `Ground
    floor`, **Make**; then `A102`, `Section`. On **A101**, drag **Level 0** from the Project panel onto the sheet and **Place
    schedule…** `L15 Doors`; select the plan's viewport and type **Title on sheet** `L15 PLAN`. On **A102**, **Place
    view…** **Section 1**. On each sheet, double-click the **Drawn by** field and type your initials. Lesson 14,
    steps 2–5 and 7.

## Export and check

18. **IFC4.** **File menu** › **Save to file**, then **File menu** › **Download IFC**. Lesson 01, step 12.
19. **The schedule as text.** Open `L15 Doors` and press **Export TXT**. Lesson 13, step 8.
20. **The sheets as one PDF.** On a sheet, **Download PDF** on the left rail: **Check all**, **One file**, **Download PDF**. Lesson 14, step 10.
21. **Check.** Open the lesson file check (`app/check/?lesson=15`) and drop each of the three files on it in turn. It
    picks the check by the file. Warnings (!) do not stop you passing; a red line names what to look at again. The
    files do not leave your computer. Then go through the list below with the PDF open.

## The PDF, checked by you

- [ ] The plan shows grids 1, 2, A and B with those names.
- [ ] The door tags read `D-01` (south) and `D-02` (north); the room has one room tag.
- [ ] `L15 NOTE` and a dimension of 800 between grids 1 and 2 are on the plan.
- [ ] The plan is cropped to the house and its title reads `L15 PLAN` at 1:100.
- [ ] A102 shows the section, with the roof cut in it.
- [ ] A101 holds the door schedule with two rows, D-01 and D-02.
- [ ] Both title blocks show `L15 Client` and `L15-001`, and your initials as Drawn by.

## What the check reads

| File | Check | To pass | The most likely reason if not |
|---|---|---|---|
| IFC | storeys | storeys at 0 and 300 cm | a level missing, or at another height |
| IFC | floors | at least one floor (roofs not counted) | the floor missing |
| IFC | ceiling | one ceiling, its lower face 260 cm above its level | no ceiling; another height |
| IFC | furniture | at least two pieces, one on each storey | both pieces on one level |
| IFC | roof | one roof; a gable at 30° (warnings) | all four edges still define a slope |
| IFC | attached walls | two walls 300 cm high, two rising to the roof (400–560 cm) | the short walls not attached; the long walls attached too |
| TXT | rows, values, order | `D-01` is `L15-D90`, `D-02` is `L15-D80`, in that order | marks not typed; types swapped; not sorted by Mark |
| PDF | pages, size | 2 pages (error); 420 × 297 mm each (warning) | one file per sheet; another paper |

## What you did

- One model fed every drawing: the plan, the section, the schedule and the sheets all read the same walls and doors.
- A change in one place (a mark typed into a tag, a slope edge cleared) showed in every view, schedule and file.
- The exports were checked without opening the tool: what the IFC, the schedule text and the PDF say is what a
  colleague, a cost planner or a printer would get from you.
