---
title: A room with the Wall tool
slug: room-with-walls
summary: Draw walls on their axes, fill the room, name the walls after the compass and read the net area.
time: 20 min
---
In this tutorial you will draw the same room again, this time with the **Wall** tool, fill it with the **Room** tool and name the walls after the compass. Now the model knows the walls are walls: they have a thickness, a length and a height. The next two tutorials go on from this room, and windows and the door find the walls by their names.

If you finished the previous tutorial, the scene starts with the mass you made there. Draw the room next to it: two rooms of the same size side by side show how a volume hollowed out by hand differs from an architectural wall. If you did not, the scene is empty.

## Draw the walls

Choose the **Wall** tool (W). In the panel on the right, let the wall type be **Outer wall** (0.25 m) and **The line drawn is** **Axis**: the line you draw runs through the middle of the wall.

1. Click on the ground where the wall starts. If your mass is in the scene, click in the open about 2 m to its right; a click near the mass snaps to its corners.
2. Move the mouse to the right, type `6` and press **Enter**.
3. Move the mouse up, type `4`, **Enter**.
4. To the left, `6`, **Enter**.
5. Click the first point: the walls close into a ring.

Drawing is easier from above: press **Top** among the view buttons.

## Fill the room

Choose the **Room** tool and click once inside the walls. The room fills the space the walls close; it is see-through and its area is in the panel. With the room selected, type `Living room` in the panel's **Name** box and press **Enter**.

## Name the walls

The ring was drawn as one wall. To put a window or a door on a given wall, each side has to be a wall of its own:

1. Select the wall. In the panel, press **Split at its corners**: the ring becomes four walls, still joined at the corners.
2. The compass at the bottom right points north. You started drawing to the right; that first 6 m wall is on the south.
3. Select each wall and type its name in the **Name** box: the long wall you drew first is **South Wall**, the short wall on the right **East Wall**, the long wall across **North Wall**, the one on the left **West Wall**.

Last, if your mass is in the scene, click **Mass** in the **Outline** and press the **Delete** button on the left (or the Delete key). You have seen the comparison; the tutorials after this go on with this room only.

:::compu3d data-title="Room" data-height="700" data-tools="wall room select delete" data-from="~/ogretici/duvarlar-ve-aciklik"
With the Wall tool, draw a closed room whose axes are 6 m × 4 m (Outer wall, 0.25 m); fill it with the Room tool and name it Living room. Split the wall at its corners and name the four walls South, East, North and West Wall; delete the mass if it is there.
```json
{"unit":"m","objects":[]}
```
```check
count(Wall) = 4
thickness(Wall "South Wall") = 0.25
thickness(Wall "East Wall") = 0.25
thickness(Wall "North Wall") = 0.25
thickness(Wall "West Wall") = 0.25
length(Wall "South Wall") > 5
length(Wall "East Wall") < 5
area(Room "Living room") = 21.56 ± 0.05
count(Shape) = 0
```
:::

> **Careful:** if you put a point in the wrong place, **Esc** takes the last point back; to undo the whole drawing, Ctrl+Z (Cmd+Z on a Mac).

## Read the area

The living room reads 21.56 m², not 24. You drew the walls 6 × 4 on their axes; half of each wall (12.5 cm) went inwards. The net size inside is 5.75 m × 3.75 m: the same room that was left when you hollowed out the mass in the previous tutorial. The area measured from outside the building is 6.25 m × 4.25 m = 26.56 m²: the floor you drew in the first tutorial. Why the difference matters: [Gross and net area](~/aciklama/brut-ve-net-alan).

## What you learned

- The Wall tool draws a path; the wall rises on that path's axis (or on its left or right face).
- Going back to the first point closes the walls into a ring; the Room tool fills that ring.
- A ring drawn in one piece, split at its corners, becomes one wall per side; names are how later steps find the walls.
- The room's area is its net area: the usable area inside the walls.
