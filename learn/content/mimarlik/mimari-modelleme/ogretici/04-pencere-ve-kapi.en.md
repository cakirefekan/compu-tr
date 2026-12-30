---
title: Placing windows and doors
slug: windows-and-doors
summary: Pick windows and doors from the library and place them in walls; the wall opens by itself.
time: 15 min
---
In this tutorial you will put windows and doors from the library into the walls of the room you drew in the previous tutorial. They belong to the wall: they cut their own opening in it, the opening moves when they move, and the wall closes when they are deleted.

## Find the directions

If you finished the previous tutorial, the scene starts with your room; if not, with the same room: four 25 cm walls whose axes are 6 m × 4 m, with the Living room inside. Click a wall's name in the outline on the right: it is selected in the scene. The names you gave the walls are what you need here: the **South Wall** is the long side opposite north.

## Place the windows

Open the **Library**, choose **Window** and click the South Wall: the window fits in, the wall opens. Put a second window in the same wall and one more in the North Wall. When you have finished placing windows, press **Esc**.

## Place the door

Choose **Door** from the library and click the **East Wall**.

:::compu3d data-title="Windows and door" data-height="700" data-tools="library select move" data-from="~/ogretici/duvar-araciyla-oda" data-scene="/sahneler/ev-oda.en.json"
Put two windows in the South Wall and one in the North Wall; put a door in the East Wall.
```check
count(Window, host = "South Wall") = 2
count(Window, host = "North Wall") = 1
count(Door, host = "East Wall") = 1
sill(Window) = 0.9
```
:::

Select a window and its sizes appear in the panel: width 1.2 m, height 1.2 m, **sill height** 0.9 m: the sizes of the window you cut by hand in the second tutorial. The door, as there, is 0.9 m × 2.1 m. You can slide a window along the wall with **Move**; the opening goes with it.

## What you learned

- Windows and doors belong to a wall; their openings are not drawn separately.
- The sizes of library items change in the panel. To change a window's sill: [Setting a window's sill](~/nasil/parapet-ayarlamak).
