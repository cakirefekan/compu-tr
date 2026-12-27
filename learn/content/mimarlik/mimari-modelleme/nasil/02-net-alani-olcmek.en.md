---
title: Measuring a room's net area
slug: net-area
summary: Filling the inside of walls with the Room tool and reading the net area and the room schedule.
---
This recipe shows how to find the net area of a room whose walls are drawn.

1. Choose the **Room** tool.
2. Click once inside the walls: the room fills the space the walls close and writes its area on it.
3. Select the room and name it in the panel (Living room, Bedroom...).
4. With nothing selected, the **Room schedule** at the bottom of the panel shows all the rooms, their net areas and the total; the storeys' **gross area** is there too.

If the walls do not form a closed ring, the room does not fill. Then you can draw a rectangular room by clicking two corners, or type its size (`4x3`).

Try it:

:::compu3d data-title="Net area" data-tools="room select" data-scene="/sahneler/ev-duvarlar.en.json"
Click inside the walls with the Room tool to fill the room.
```check
count(Room) = 1
area(Room) = 21.56 ± 0.05
```
:::

This house's walls are 25 cm and their axes 6 m × 4 m: the net area is 5.75 m × 3.75 m = 21.56 m². Why not 24: [Gross and net area](~/aciklama/brut-ve-net-alan).
