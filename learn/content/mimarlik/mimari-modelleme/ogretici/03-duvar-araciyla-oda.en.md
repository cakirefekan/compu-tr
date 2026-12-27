---
title: A room with the Wall tool
slug: room-with-walls
summary: Draw walls on their axes, fill the room and read its net area.
time: 15 min
---
In this tutorial you will draw a closed 6 m × 4 m room with the **Wall** tool, then fill it with the **Room** tool and read its net area. This time the model knows the walls are walls: they have a thickness, a length and a height.

If you finished the previous tutorial, the scene starts with the mass you made there. Draw the room next to it: seeing the two side by side shows how a volume hollowed out by hand differs from an architectural wall. If you did not, the scene is empty.

## Draw the walls

Choose the **Wall** tool (W). In the panel on the right, let the wall type be **Outer wall (0.25 m)** and the line drawn the **Axis**: the line you draw runs through the middle of the wall.

1. Click on the ground where the wall starts. If your mass is in the scene, click in the open about 2 m to its right; a click near the mass snaps to its corners.
2. Move the mouse to the right, type `6` and press **Enter**.
3. Move the mouse up, type `4`, **Enter**.
4. To the left, `6`, **Enter**.
5. Click the first point: the walls close into a ring.

Drawing is easier from above: press **Top** among the view buttons.

## Fill the room

Choose the **Room** tool and click once inside the walls. The room fills the space the walls close; it is see-through and its area is written on it.

:::compu3d data-title="Room" data-tools="wall room select" data-from="~/ogretici/duvarlar-ve-aciklik"
With the Wall tool, draw a closed room whose axes are 6 m × 4 m (Outer wall, 0.25 m). Then click inside it with the Room tool to fill the room.
```json
{"unit":"m","objects":[]}
```
```check
thickness(Wall) = 0.25
area(Room) = 21.56 ± 0.05
```
:::

> **Note:** if you put a point in the wrong place, **Esc** takes back the last point; to undo the whole drawing, Ctrl+Z (Cmd+Z on a Mac).

## Read the area

The room says 21.56 m², not 24. You drew the walls 6 × 4 on their axes; half of each wall (12.5 cm) went inwards. The net size inside is 5.75 m × 3.75 m. The area measured from outside the building is 6.25 m × 4.25 m = 26.56 m². Why the difference matters: [Gross and net area](~/aciklama/brut-ve-net-alan).

## What you learned

- The Wall tool draws a path; the wall rises on the path's axis (or on its left or right face).
- Going back to the first point closes the walls into a ring; the Room tool fills that ring.
- A room's area is its net area: the usable space inside the walls.
