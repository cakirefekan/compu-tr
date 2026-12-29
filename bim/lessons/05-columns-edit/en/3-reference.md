---
lesson: 05-columns-edit
kind: reference
lang: en
title: "Reference: column parameters, family kinds, move/copy/rotate rules"
objectives: [1.5.c, 1.8.a, 2.4.a, 2.4.b]
minutes: 10
tool: bim.compu.tr
---

# Reference: column parameters, family kinds, move/copy/rotate rules

(T) type, (I) instance, (RO) read-only. Lengths in cm. The last column is the name in the BimApp 2026 help (sources.md
A40–A42); empty where it was not verified.

## Family kinds

| Kind | In this tool | Loaded? | In BimApp (A36) |
|---|---|---|---|
| System family | wall, floor, ceiling, roof, stair, ramp, railing, level, grid, room, room separation, opening | never: in every project | system family |
| Loadable family | door, window, column, component | from **Library (load)**, once per project | loadable family (RFA files) |
| In-place family | — (not in this tool) | — | in-place family |

## Rectangular column

| Parameter | Scope | Default | Meaning | In BimApp (A42) |
|---|---|---|---|---|
| Bottom level | I | the plan's level | the level the column stands on | Base Level |
| Base offset | I | 0 | distance from the bottom level | Base Offset |
| Upper level | I | the level above | the level the column reaches | Top Level |
| Top offset | I | 0 | distance from the upper level | Top Offset |
| Rotation | I | 0° | turn about its centre, counter-clockwise from the east | |
| Moves with grids | I | yes | stays on the grids it stands on when they move (a crossing, or the same place along one grid) | Moves With Grids |
| Bounds rooms | I | yes | its outline bounds the rooms around it | Room Bounding |
| Width, Depth | T | 30 or 40 | the section's sides | (family parameters; names vary) |
| Material | T | Concrete | the body's material, written to IFC | |
| Mark, Notes | I | empty | free text | Mark, Comments |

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
end, a T-joined end stretches along its own line); tick **Disjoin** on the options bar and they stay where they were.
A selected wall's middle control (the diamond) drags it; while an end is joined to an unselected wall it goes only at
right angles to itself and the joined ends follow; hold Shift to drag it freely. Dragging a wall's end leaves the
unselected walls joined to it. Disjoin starts off: our choice, as the page does not say.

> **In BimApp this is called…** *Move Elements by Dragging*: when a selected wall has an end joined to an unselected
> wall, movement is constrained "to keep the joined end from extending or shrinking"; to drag freely, "press and hold
> Shift while dragging the element." Dragging a shared end (*Drag Wall End*): "Unselected elements that are part of a
> join detach from the join" when it is moved. *Move* has a *Disjoin* option: "Click Disjoin to break the association
> between the selection and other elements before moving." Undo: "the keyboard shortcut Ctrl+Z to undo actions one at
> a time." While an element is being placed, "Press the Spacebar to rotate the element clockwise in 90 degree
> increments." The tool follows the dragging rules, Shift, the end drag, Disjoin and Ctrl+Z as above; the Spacebar's
> 90° turn while placing is not built (a tap flips a selected wall, door or window).
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## In IFC

| Tool | IFC4 (sources.md C) |
|---|---|
| column | IfcColumn, PredefinedType COLUMN; its type IfcColumnType named "Family: Type" |
| column material | IfcMaterial on the type (IfcRelAssociatesMaterial) |
| grid lines | IfcGrid with IfcGridAxis, AxisTag = the grid's name |
