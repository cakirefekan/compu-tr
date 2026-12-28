---
lesson: 05-columns-edit
kind: how-to
lang: en
title: "How to: load a family, place columns, copy, rotate, move"
objectives: [2.4.a, 1.5.c, 1.8.a]
minutes: 10
tool: bim.compu.tr
---

# How to: load a family, place columns, copy, rotate, move

Short recipes. Why it works this way is in 4-explanation.md, every parameter in 3-reference.md.

## Load a family from the library

Project tree › **Library (load)** › the family's line › **+**. Its types appear under **Families and types**; the
line leaves the library list (a family is loaded once). Choosing **Column** with no column family loaded loads
**Rectangular column** for you.

## Place a column on a grid crossing

**Column** › the type in the **Type** selector › click the crossing (crossings snap). The column's **Bottom level**
is the plan's level, its **Upper level** the level above.

## A column that stops below the next level

Select it › **Instance parameters** › **Top offset** (negative to stop lower), or another **Upper level**.

## A column that does not bound rooms

Select it › clear **Bounds rooms**. The rooms around it are worked out again without its outline.

## Copy at an exact distance, several times

Select › **Copy** › click a start point › point the direction › type the distance › Enter. The copy becomes the
selection, so the next start point and distance make the next copy. Esc ends the tool.

## Copy a row to the next grid line

**Select** › click the first, Shift-click the others › **Copy** › click a crossing of the row › click the same
crossing on the next grid line.

## Rotate about a point

Select › **Rotate** › click the centre › click a direction: the angle is measured from the east, in 5° steps (north
is 90°). Or, after the centre, type an angle and press Enter: the selection turns counter-clockwise by it. The **Rotation** of columns and components changes with it.

## Move by a typed distance, or put it back

Select › **Move** › click a start point › point the direction › type the distance › Enter. A wrong move: **Undo**
(Ctrl+Z). An exact position: type it in the **Shape** block (**Location**, x and y).

> **In BimApp this is called…** *Load Family*; *Column: Architectural*; *Move*, *Copy* (with *Multiple*), *Rotate*
> (with *Angle*) on the Modify tab.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
