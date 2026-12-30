---
title: Massing tools
slug: massing-tools
summary: The tools in this course's scenes, the box's panel and the tasks' checks.
---
## Tools

| Tool | Shortcut | What it does |
|---|---|---|
| **Select** | Space | Selects an object; Shift adds to the selection. In the outline too, Shift selects more than one. |
| **Box** | | Puts a 1 m box in the scene (in a scene whose unit is the metre) and selects it. |
| **Union** | | Makes the selected solids one; the result takes the name of the one selected first. |
| **Difference** | | Carves the others out of the one selected first; the others disappear. |
| **Intersection** | | Keeps only what the selected solids have in common. |
| **Section** | X | Cuts the model with a plane; it changes how the model looks, not the model, but checks can read its direction and place. More: [Take a section](~/nasil/kesit-almak). |
| **Delete** | Delete | Deletes the selected object. |

Union, Difference and Intersection need at least two selected objects and work with **closed solids**: watertight solids where every edge is shared by two faces. Boxes are always closed.

## The box's panel

| Field | Meaning |
|---|---|
| **Name** | The object's name; checks find the object by it. Two objects in a scene cannot have the same name. |
| **Position** | The middle of the box's base, as x, y, z. |
| **Rotation** | Turning about the axes, in degrees. |
| **Size** | The sizes in X, Y and Z. After a boolean operation, the solid's overall sizes. |

Under the panel are the number of faces, the volume, the last boolean operation (Union or Difference) and whether the solid is closed.

## Checks

This course's tasks use these checks:

| Check | What it looks at |
|---|---|
| `count = 1` | The number of objects in the scene. |
| `closed(Block) = yes` | Whether the solid is closed. |
| `made(Block) = difference` | The last boolean operation that made the solid: `union` or `difference`. |
| `volume(Block) = 540 ± 1` | The volume, in the cube of the scene's unit. |
| `size(Block) = 17 x 8 x 6` | The overall sizes, x × y × z. |
| `section = y` | Which way the open section runs: `x`, `y`, `plan` or `none` (no section). |
| `section(y) = 1 ± 0.05` | Where the section is: the coordinate the section bar shows. |
