---
lesson: 13-schedules
kind: mirror-task
lang: en
title: "Mirror task: a door schedule and a window schedule in BimApp, exported as text"
objectives: [3.4.a, 3.4.b, 3.4.c]
minutes: 45
tool: BimApp
export: [txt]
check: [auto]
checker: bim/public/app/check/checks-p2a-b.js (MIRROR_13; expect.json)
---

# Mirror task: a door schedule and a window schedule in BimApp, exported as text

Build the house of the tutorial (1-tutorial.md) in real BimApp, make its two schedules, number the windows in the window
schedule, and export both schedules as delimited text. The tool's checker reads the two files.

Each step says what to do and how BimApp behaves, with Vendor help page (BimApp 2026 help, opened on 28 December
2026; sources.md). This lesson is independent of Vendor; BimApp is a trademark of Vendor. Without BimApp, skip this
task; the questions are answered without the software.

## The target

| | |
|---|---|
| Levels | two: the ground level and an upper level |
| Door types | `L13-D80` (Width 800 mm) and `L13-D90` (Width 900 mm), duplicates of a single door type |
| Window types | `L13-W120` and `L13-W60`, duplicates of a fixed window type |
| Ground level | 2 doors `L13-D80`, 3 doors `L13-D90`, 2 windows `L13-W120`, 2 windows `L13-W60` |
| Upper level | 1 door `L13-D80`, 1 door `L13-D90` (the filter must leave them out) |
| Door schedule `L13 Doors` | Family and Type, Width, Count (and Level); only the ground level; sorted by Family and Type; not itemized: two rows |
| Window schedule `L13 Windows` | Mark, Family and Type; itemized; sorted by Mark; marks typed in the schedule: `W-01`, `W-02` (the W120s), `W-03`, `W-04` (the W60s) |
| Exports | `L13-doors-<your name>.txt`, `L13-windows-<your name>.txt` |

## Steps

1. **Model.** A metric template with two levels. Walls round a 10 × 6 m box on both levels. Duplicate a single door
   type twice (`L13-D80`, `L13-D90`) and set their *Width* (a type property: "The width of the door") to 800 and
   900 mm. Duplicate a fixed window type twice (`L13-W120`, `L13-W60`). Place the doors and windows of the target.
   Create a New Family Type in a Project: https://example.invalid/removed-link
   Door Type Properties: https://example.invalid/removed-link

2. **The door schedule (3.4.a).** View tab › Create › Schedules › *Schedule/Quantities*; "Select a component from the
   category list": doors; *Schedule building components*; name `L13 Doors`; *OK*.
   Create a Schedule or Quantity: https://example.invalid/removed-link

3. **Fields (3.4.b).** On the *Fields* tab add *Family and Type*, *Width*, *Count* and *Level* to *Scheduled Fields*, in
   that order (the list "shows the order in which they appear in the schedule").
   Select Fields for a Schedule: https://example.invalid/removed-link

4. **Filter (3.4.b).** On the *Filter* tab: *Level*, equal to the ground level. Two doors drop out. (Filters "are case
   sensitive"; there can be "up to 8 filters, and all filters must be satisfied".)
   Filter Data in a Schedule: https://example.invalid/removed-link

5. **Sort, and not itemized (3.4.b).** On the *Sorting/Grouping* tab: *Sort by* *Family and Type*, *Ascending*; clear
   *Itemize every instance*: "multiple instances collapse to the same row based on the sorting parameter". Two rows,
   counts 2 and 3. Leave *Header*, *Footer* and *Grand totals* off for the export.
   Sort and Group Fields in a Schedule: https://example.invalid/removed-link

6. **The window schedule (3.4.a, 3.4.b).** A second schedule, windows, `L13 Windows`: fields *Mark* and *Family and
   Type*; sorted by *Mark*; *Itemize every instance* on. Four rows.

7. **Type the marks (3.4.c).** "To edit a cell, click in it": type `W-01` and `W-02` into the marks of the two
   `L13-W120` rows, `W-03` and `W-04` into the `L13-W60` rows. Select a window in the plan and look at its *Mark* in
   the Properties palette (that the cell wrote the window is what you are checking; sources.md D).
   Modify a Schedule: https://example.invalid/removed-link
   Window Instance Properties: https://example.invalid/removed-link

8. **Export both (3.4).** Open each schedule: File tab › Export › Reports › *Schedule*, a name from the target;
   *Export column headers*: *One row*; group headers, footers and blank lines off; *Field delimiter*: tab; *Text
   qualifier*: double quote. *OK*.
   Export a Schedule: https://example.invalid/removed-link

9. **Check.** The tool's check page (`app/check/?lesson=13` on bim.compu.tr): drop each file in turn; or, in the
   repository, `node bim/lessons/13-schedules/check.mjs L13-doors-yourname.txt en` (and the windows file). The files do
   not leave your computer. Warnings (!) do not stop you passing.

## What the checker looks at

| Check | To pass | Most likely reason if not |
|---|---|---|
| File | told apart as the door or the window schedule by its headings | another schedule exported |
| Read | a heading row and rows, in tab-, semicolon-, comma- or space-delimited text | exported as something else |
| Columns | doors: *Family and Type*, *Width*, *Count*; windows: *Mark*, *Family and Type* | a field not added |
| Headings (warning) | found by their words | headers not exported; a BimApp in another language (the columns are then found by their values) |
| Rows | doors: one row for `L13-D80` and one for `L13-D90`; windows: `W-01`…`W-04` | itemized (five rows); marks not typed |
| Values | doors: widths 80 and 90 cm (in mm, cm or m), counts 2 and 3; windows: W-01 and W-02 are `L13-W120`, W-03 and W-04 `L13-W60` | the filter missing (counts 3 and 4); marks given to the wrong windows |
| Order | doors by Family and Type; windows by Mark | sort missing or descending |
| Skipped rows (warning) | none | a group header, footer or blank line exported |
