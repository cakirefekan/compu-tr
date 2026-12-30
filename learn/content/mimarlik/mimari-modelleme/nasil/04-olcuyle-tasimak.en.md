---
title: Moving an object by an exact distance
slug: move-by-distance
summary: Moving by an exact distance or by x, y, z with the Move tool, locking to an axis.
---
This recipe shows how to move a selected object by a given distance.

1. Select the object and open the **Move** tool.
2. Click one of the object's corners as the starting point.
3. Move the mouse in the direction you want to go. Close to an axis, the movement snaps to it; the **X**, **Y** or **Z** key locks it to that axis.
4. Type the distance and press **Enter**: `3` moves it 3 units that way.

To move along three axes at once, type the values with semicolons: `3; 0; 1` moves it 3 units in x, 0 in y and 1 in z.

For evenly spaced copies of the same object, type `x5` after moving: five copies, at equal steps.

Try it:

:::compu3d data-title="Move" data-tools="move"
Move the box 3 units in the x direction.
```json
{"objects": [{"name": "Box", "box": [1, 1, 1]}]}
```
```check
position(Box) = 3, 0, 0
```
:::
