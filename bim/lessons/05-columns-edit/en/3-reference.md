---
lesson: 05-columns-edit
kind: reference
lang: en
title: "Reference: column parameters, family kinds, move/copy/rotate rules"
objectives: [K05.c, K08.a, K12.a, K12.b]
terms: [column, loadable-family, library, grid, move, copy, rotate, type-editor, room-bounding]
minutes: 10
tool: bim.compu.tr
---

# Reference: column parameters, family kinds, move/copy/rotate rules

(T) type, (I) instance, (RO) read-only. Lengths in cm.

## Family kinds

| Kind | In this tool | Loaded? |
|---|---|---|
| System family | wall, floor, ceiling, roof, stair, ramp, railing, level, grid, room, room separation, opening | never: in every project |
| Loadable family | door, window, column, component | from **Load from library…**, once per project |
| In-place family | — (not in this tool) | — |

## Rectangular column

| Parameter | Scope | Default | Meaning |
|---|---|---|---|
| Bottom level | I | the plan's level | the level the column stands on |
| Base offset | I | 0 | distance from the bottom level |
| Upper level | I | the level above | the level the column reaches |
| Top offset | I | 0 | distance from the upper level |
| Rotation | I | 0° | turn about its centre, counter-clockwise from the east |
| Moves with grids | I | yes | stays on the grids it stands on when they move (a crossing, or the same place along one grid) |
| Bounds rooms | I | yes | its outline bounds the rooms around it |
| Width, Depth | T | 30 or 40 | the section's sides |
| Material | T | Concrete | the body's material, written to IFC |
| Mark, Notes | I | empty | free text |

Height = elevation of the upper level + top offset − (elevation of the bottom level + base offset).

## Move, copy, rotate

| | Move | Copy | Rotate |
|---|---|---|---|
| Input | start point, target point or typed distance | start point, target point or typed distance | centre, then a direction (5° steps from the east) or a typed angle and Enter (counter-clockwise) |
| Changes | position | makes new elements; the copies are selected | position; **Rotation** of columns and components |
| Keeps | type, every other value | type, values (marks are emptied; rooms get new numbers, grids new names) | type, every other value |
| Hosted elements (doors, windows) | go with their wall; moved alone, they slide along it | copied with their wall | turn with their wall |
| Levels | not moved | not copied | not turned |

Snaps while picking points: grid crossings and ends, wall ends and middles, then 5 cm steps; horizontal and vertical
from the last point.

Joined walls: **Move** keeps the joins of the walls joined to the moved ones (an L-joined end goes with the moved
end, a T-joined end stretches along its own line); tick **Disjoin (joined walls stay)** in the options above the plan and they stay where
they were.
A selected wall's middle control (the diamond) drags it; while an end is joined to an unselected wall it goes only at
right angles to itself and the joined ends follow; hold Shift to drag it freely. Dragging a wall's end leaves the
unselected walls joined to it. Disjoin starts off.

## In IFC

| Tool | IFC4 |
|---|---|
| column | IfcColumn, PredefinedType COLUMN; its type IfcColumnType named "Family: Type" |
| column material | IfcMaterial on the type (IfcRelAssociatesMaterial) |
| grid lines | IfcGrid with IfcGridAxis, AxisTag = the grid's name |
