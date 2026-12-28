---
lesson: 13-schedules
kind: tutorial
lang: en
title: "A door schedule and a window schedule that the model fills in"
objectives: [3.4.a, 3.4.b, 3.4.c]
minutes: 40
tool: bim.compu.tr
---

# A door schedule and a window schedule that the model fills in

In this lesson you make a small two-storey house with doors and windows of four types, and two schedules of them. The
door schedule counts the ground-floor doors by type; the window schedule lists every window, and you number the
windows by typing into it. Then you export both as text files.

Keep to the types and counts: the mirror task (5-mirror-task.md) checks the two files.

You need: a browser tab with bim.compu.tr. Time: about 40 minutes.


## 1. Two storeys of walls

1. **New**. **Project name** `L13 Schedules`, **Length unit** **cm**. The project has **Level 0** and **Level 1**.
2. In the **Level 0** plan: **Wall**, the **Rectangle** mode, **Basic wall: Brick 19 + plaster 2+2**; click (0, 0),
   then (1000, 600).
3. In the **Level 1** plan, the same rectangle.

## 2. Four types

In the project tree, under **Door**, press **…** next to **80 × 210 cm** of **Single door**: **Duplicate**, name
`L13-D80`. Next to **90 × 210 cm**: **Duplicate**, `L13-D90`. Under **Window**, **Fixed window**: **120 × 150 cm**
→ `L13-W120`, **60 × 60 cm** → `L13-W60`.

## 3. Doors and windows

1. **Level 0** plan, **Door**: two of **L13-D80** on the lower wall at x ≈ 200 and 400; three of **L13-D90**, one on
   the lower wall at x ≈ 700 and two on the upper wall at x ≈ 300 and 700.
2. **Level 1** plan: one **L13-D80** (lower wall, x ≈ 300) and one **L13-D90** (lower wall, x ≈ 700).
3. **Level 0** plan, **Window**: first two of **L13-W120** on the left wall (y ≈ 150 and 450), then two of **L13-W60**
   on the right wall (y ≈ 150 and 450). Their **Mark**s are 1, 2, 3, 4 in that order.

## 4. A door schedule

1. In the project tree, **Schedules** › **New schedule…**, **Category** **Door**, **Name** `L13 Doors`, **OK**. It
   opens in a panel over the views: one row per door, seven rows, with the fields **Mark**, **Family and type**, **Width**, **Height**, **Level**.
2. **Properties…** opens the schedule's settings above the table; every change shows at once. Under **Fields**, remove
   **Mark** and **Height** (×); pick **Count** in the list and press **Add**. Order them with ↑ and ↓: **Family and
   type**, **Width**, **Count**, **Level**. Every row's **Count** is 1: each row is one door.

A schedule is not typed in: it is read from the model. Go to the Level 1 plan and delete its L13-D80 door: the schedule
has six rows. **Undo**: seven again.

> **In BimApp this is called…** a schedule (View tab › Create › Schedules › *Schedule/Quantities*; "Select a component
> from the category list", *Schedule building components*), with fields chosen on the *Fields* tab of *Schedule
> Properties*; the list there "shows the order in which they appear in the schedule". "A schedule is a tabular display
> of information", and "All schedules update automatically when you modify the model."
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 5. Only the ground floor

1. Under **Filter**, **Add a filter**: **Level**, **equals**, `Level 0`. Five rows: the two doors of Level 1 are
   gone from the schedule (not from the model).
2. Type `level 0` with a small "l" instead: the tool shows no rows, because text filters are case-sensitive. Put
   `Level 0` back.

> **In BimApp this is called…** the *Filter* tab: "up to 8 filters, and all filters must be satisfied". "Filters are
> case sensitive." Vendor own example is a door schedule filtered by level. A field can filter while hidden.
> https://example.invalid/removed-link

The operators the tool offers (equals, does not equal, greater than, less than, contains, begins with) are its own
choice; the Vendor page opened does not list BimApp (sources.md D).

## 6. Sorted, grouped, counted

1. Under **Sort / group**, **Add a sort level**: **sort by** **Family and type**, **ascending**. The L13-D80 doors
   come first.
2. Clear **Itemize every instance**. Two rows:

   | Family and type | Width | Count | Level |
   |---|---|---|---|
   | Single door: L13-D80 | 80 | 2 | Level 0 |
   | Single door: L13-D90 | 90 | 3 | Level 0 |

3. Remove the sort (no sort key) with itemize still off: one row, count 5. Put the sort back.
4. Tick **Grand totals**: a last row counts 5 doors. Clear it again.

Rows that are collapsed show a value only where all their doors agree: **Width** is one value per type, so it shows.

> **In BimApp this is called…** the *Sorting/Grouping* tab: *Sort By*, *Then By*, ascending or descending, *Header*,
> *Footer*, *Blank Line*, and *Itemize every instance*: "This option displays all instances of an element in individual
> rows"; cleared, "multiple instances collapse to the same row based on the sorting parameter", and "If you do not
> specify a sorting parameter, all instances collapse to one row." *Count* can be scheduled but not sorted by.
> https://example.invalid/removed-link

## 7. A window schedule you type into

1. **Schedules** › **New schedule…**, **Category** **Window**, **Name** `L13 Windows`, **OK**. In **Properties…**,
   under **Fields**, keep **Mark** and **Family and type** only. Under **Sort / group** sort by **Mark**. Four rows: 1,
   2, 3, 4.
2. Click the **Mark** cell that reads 1 and type `W-01`, Enter. Then `W-02`, `W-03`, `W-04` for the others. Read-only
   cells (greyed) cannot be typed into.
3. Click the W-03 row and **Show in model**: the Level 0 plan opens with that window selected; its **Mark** is
   W-03. The schedule changed the window.
4. Go back to `L13 Doors` and type `85` into the **Width** of the L13-D80 row. The tool asks first: Width is a type
   value, so both L13-D80 doors of the project change (also the one on Level 1). **OK**, look at a door, then **Undo**:
   80 again.

> **In BimApp this is called…** modifying a schedule: "To edit a cell, click in it." In schedules grouped by type,
> "changes to a type are propagated to all instances of that type".
> https://example.invalid/removed-link

That an instance cell writes that one element's value is this tool's rule; the Vendor pages opened do not say it in
words (sources.md D).

## 8. Export

Open `L13 Doors` and press **Export TXT**: a tab-delimited text file with one header row. The same for
`L13 Windows`. Drop each file on the check page (`app/check/?lesson=13`): the tool's own files pass the same check as
BimApp.

## What you learned

- A schedule is a table read from the model: change the model and the schedule changes, and the other way round.
- Fields choose the columns, filters the rows (all must hold, case-sensitive), sorting the order.
- With itemize off, rows with equal sort values collapse into one, with a count; with no sort, everything is one row.
- Typing into a cell writes the element (an instance value) or the type (a type value, for every element of it).

Next: recipes (2-how-to.md), the parameters (3-reference.md), why (4-explanation.md), the mirror task (5-mirror-task.md).
