---
title: Architectural tools
slug: architectural-tools
summary: The architectural tools in the toolbar, their shortcuts and what they make.
---
The tools are given in the order of 3d.compu.tr's **Architecture** tool set. Those with no shortcut are chosen from the toolbar.

## Drawing and editing

| Tool | Shortcut | What it does |
|---|---|---|
| Select | Space | Selects what is clicked; Shift adds to the selection; dragging selects with a box |
| Move | M | Moves the selection; a typed number is the distance, `x5` makes an array of copies |
| Rotate | Q | Turns the selection around an axis, in 15° steps |
| Scale | S | Makes the selection larger or smaller |
| Rectangle | R | Draws a rectangle on the ground or on a face; `5x4` gives its size |
| Line | L | Draws edges; a closed line becomes a face |
| Push/pull | P | Moves a face along its own direction; changes the size of a sized object |
| Inset | I | Draws a new face inside a face, at an equal distance |
| Tape measure | T | Measures between two points; leaves a guide line from an edge |
| Duplicate | D | Makes a twin of the selection |
| Section | X | Cuts the model with a plane |

## Architectural objects

| Tool | What it makes | Its sizes |
|---|---|---|
| Wall | A wall along a path; back at the first point it closes into a ring | Type and thickness (outer 25 cm, inner 15 cm, partition 10 cm), axis or left/right face, height |
| Slab | A slab from an outline; its top at the floor level | Outline, thickness |
| Room | A see-through volume filling the inside of walls | Net area, height, volume |
| Column | A repeated structural element | Width, depth, height |
| Axis | Named guide lines (1, 2... / A, B...) | Spacing |
| Library | Windows, doors, furniture, stairs, plants | Per item; a window: width, height, sill |
| Roof | A roof on a selected room, slab or ring of walls | Form (flat, shed, gable, hip), pitch, overhang |
| Add storey | A new storey on top; the first time, everything there becomes the ground floor | Level, floor-to-floor height |

## Storeys

With a storey selected, the panel has: **Copy storey on top** (a typical floor), **Add storey below** (a basement), **Delete storey**. When a storey's height changes, the storeys above move.

## In the panel

With nothing selected: the **North angle**, the **Room schedule** (the rooms' net areas), the storeys' **gross area**, and with a plot, the **Zoning** table: site coverage, floor area ratio, maximum height and setbacks (the panel labels the first three TAKS, KAKS / FAR and Hmax, their Turkish names).
