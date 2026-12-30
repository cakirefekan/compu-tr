---
title: From a mass to walls
slug: mass-to-walls
summary: Hollow out the volume to give walls a thickness, then cut a door and a window.
time: 20 min
---
In this tutorial you will turn the volume you made in the last step into 25 cm walls, then cut a door and a window. This is the way of mass modelling: first a solid volume, then what is taken out of it.

If you finished the previous tutorial, the scenes start from your own volume and each step builds on what you did in the one before; if not, from a prepared volume.

## Wall thickness

**Inset** (I) draws a new face inside a face, at an equal distance from its edges. Inset the top face by 0.25 m; then push the face left in the middle 2.8 m down with **Push/pull**. When the face reaches the floor the inside is emptied, and 25 cm walls are left: the tool's outer wall thickness. Inside them is a 5.75 m × 3.75 m room.

:::compu3d data-title="Walls" data-tools="inset pushpull" data-from="~/ogretici/zeminden-hacme" data-scene="/sahneler/duvarlar.en.json"
Inset the top face by 0.25 m; push the middle face 2.8 m down with Push/pull to bring out the walls.
```check
volume(*) = 14
closed(*) = yes
height(*) = 2.8
```
:::

As you push with the mouse, when the face nears the bottom face the tool shows that it will go through, and snaps there.

## Cut a door

Openings are drawn on a wall's face and pushed in. On the front wall, draw a 0.9 m × 2.1 m rectangle touching its bottom edge, and push it 0.25 m in, through the wall.

:::compu3d data-title="Door" data-tools="rect pushpull measure" data-from="previous" data-scene="/sahneler/kapi.en.json"
On the front wall, draw a 0.9 m × 2.1 m door rectangle that touches the ground, and push it 0.25 m in, through the wall.
```check
volume(*) = 13.528
closed(*) = yes
```
:::

A rectangle drawn on a face splits that face; pushing the piece to the other side opens a hole there.

## Cut a window

A window is cut the same way, only higher up. Draw a 1.2 m × 1.2 m window on the right wall, its bottom edge 0.9 m above the ground. You can check the height with the **Tape measure** (T).

:::compu3d data-title="Window" data-tools="rect pushpull measure" data-from="previous" data-scene="/sahneler/pencere.en.json"
On the right wall, draw a 1.2 m × 1.2 m window with its bottom edge 0.9 m above the ground, and push it through the wall.
```check
volume(*) = 13.168
closed(*) = yes
```
:::

> **Tip:** to put the window's bottom edge at exactly 0.9 m, first leave a guide line 0.9 m above the wall's bottom edge with the Tape measure; the rectangle's first corner snaps to it.

The height of a window's bottom edge above the floor is its **sill height**. 0.9 m is a common value for a home; others are in [Common architectural sizes](~/basvuru/yaygin-olculer).

## What you learned

- A wall's thickness can be made by hollowing out a volume: inset, then push until it goes through.
- An opening is a shape drawn on a wall's face and pushed through it.

This works for any shape but is slow, and the model does not know "this is a wall". In the next tutorial you will make the same room with the architectural tools.
