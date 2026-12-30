---
lesson: 03-roofs-attach
kind: tutorial
lang: en
title: "A gable roof, and walls that rise to meet it"
objectives: [K03.c, K01.c, K03.d]
terms: [roof, slope, overhang, attach, core, constraints]
minutes: 50
tool: bim.compu.tr
---

# A gable roof, and walls that rise to meet it

In this lesson you put a roof on a small 8 × 6 m house: first a hip roof made from the walls, then you turn it into a
gable roof by telling two of its edges not to slope. The walls under the gables stop at 300 cm and leave a triangle
open; you attach their tops to the roof and they rise to meet it, and follow it when the slope changes. At the end you
attach a wall's base to a floor.

Keep to the sizes given: at the end you export the house, and the lesson file check compares the IFC file with them.

You need: a browser tab with bim.compu.tr. Time: about 50 minutes.

## 1. The house

1. **File menu** › **New project**; then **File menu** › **Project information…**: **Project name** `L03 Gable`, **Length unit** **cm**, **OK**.
2. In the **Level 0** plan choose **Wall**, **Rectangle**, the type **Basic wall: Brick 19 + plaster 2+2** (23 cm), and
   click (0, 0) and (800, 600). Four walls, from **Level 0** to **Level 1** (300 cm).
3. **Floor**, **From walls**, type **Floor: RC 15 + screed**; click a wall.

## 2. A roof from the walls

1. Stay in the **Level 0** plan: the roof is made by picking walls, and the walls show in the plan of the level they
   stand on. Choose **Roof**, the **From walls** mode and the type **Roof: Timber 20**.
2. Above the plan, set **Slope** to 30 and **Overhang** to 50, and leave **Extend into the wall, to its core**
   cleared.
3. Click one of the walls. The tool follows the closed ring of walls and puts the roof on their top: select the roof
   and read **Bottom level** **Level 1**, **Base offset** 0, **Slope** 30°.
4. Look at it in **3D**: four sloping faces, a hip roof. Its **Area** is about 77.06 m², the sloping area: the roof's
   plan is 923 × 723 cm (the walls' outer faces, 823 × 623, plus 50 cm all round), and 66.73 m² ÷ cos 30° = 77.06 m².

Try where the overhang is measured from: **Undo** (Ctrl+Z) the roof, tick **Extend into the wall, to its core**, and
click a wall again. In the roof's **Shape** group the corners are now at 809.5 and −9.5 instead of 811.5 and −11.5:
the edges start from the walls' core (the brick), 2 cm of plaster further in, and the 50 cm overhang is measured from
there. **Undo**,
clear the box, and click a wall once more.

## 3. From hip to gable: edges that do not slope

1. Select the roof and open its **Shape** group. Each row is a corner, and under it the edge that starts there:
   **Defines slope**, **Slope**, **Overhang**.
2. Find the two short edges, the 6 m ones on the east and west: the edge that starts at the corner (811.5, −11.5) and
   the one that starts at (−11.5, 611.5). Clear **Defines slope** on both.
3. Look in **3D**: two sloping faces meeting at a ridge along the long side, and a vertical triangle at each end
   above the east and west walls. The roof is a gable roof now. Its **Area** did not change (77.06 m²): every face
   still slopes at 30°, over the same plan.

Each edge has its own slope and overhang. Try one: give the south edge (starting at (−11.5, −11.5)) a **Slope** of 45
and look at the roof, then set it back to 30. The roof's own **Slope** in its **This element's values** sets every
slope-defining edge at once.

## 4. Walls up to the roof: attach the top

Under each gable there is now an open triangle: the east and west walls stop at 300 cm.

1. Select the east wall (the one along x = 800). In **This element's values**, open the **Constraints** group: at its bottom are the **Attachment** rows.
2. In **Top attached to** choose the roof (the only entry that starts with **Roof**). The wall rises and its top
   follows the underside of the roof: in **3D** the triangle is closed. In **This element's values**, **Top attached**
   reads yes, and **Area** went from 18.00 to about **23.94 m²**.
3. Do the same with the west wall. (Several walls can be attached at once: select them with Shift and choose
   the roof once in the **Constraints** group.)
4. The north and south walls stay at 300 cm (24.00 m²). Attach the north wall's top to the roof too and look: it rises
   to about 312 cm (24.99 m²). The roof starts at 300 cm at its eave, 61.5 cm outside the wall's centre line, and
   climbs from there, so above the wall its underside is a little higher. Set the north wall's **Top attached to**
   back to **—**: in this house the eaves walls stop at 300 cm.

Now change the roof and watch the walls follow: select the roof and set its **Slope** to 35. The gable walls grow
with it (about 25.42 m² each). Set it back to 30.

Detach and attach again: select the east wall and set **Top attached to** to **—**. It drops back to its **Top
level** (300 cm, 18.00 m²) and **Top attached** reads no. Choose the roof again.

## 5. A wall's base on a floor

1. Select the north wall. In **Base attached to** choose the floor (the entry that starts with **Floor**).
2. Select the floor and set **Height above level** to 15. Select the north wall again: its base came up to 15 cm with
   the floor's top face (**Base attached** yes, **Area** 22.80 m²); the other walls still start at 0.
3. Set the floor's **Height above level** back to 0, and the north wall's **Base attached to** back to **—**.

A wall's top attaches to a floor, a ceiling or a roof above it; its base to a floor below it. Anything else is refused
("A wall attaches only to a floor, ceiling or roof").

## 6. Save and export IFC4

**File menu** › **Save to file**, then **File menu** › **Download IFC**. In the file: the roof as an IfcRoof of form GABLE_ROOF, made of two roof slabs
(IfcSlab, ROOF) each with its PitchAngle of 30°; the gable walls taller than the eaves walls, with their real shape.
Drop the file on the lesson file check page (`app/check/?lesson=03`): it reads these and the walls' heights, and lists
what does not match yet (4-explanation.md). The file does not leave your computer.

## What you learned

- A footprint roof is a closed loop of edges; each edge decides whether it slopes, at what angle, with what overhang.
  Two opposite sloping edges make a gable, one makes a shed, all of them a hip.
- Made from walls, the edges sit on the walls' outer faces, or their core faces with *extend into the wall*; the
  overhang is measured from there.
- A wall's top attached to a roof follows the roof's underside, and keeps following it; detached, it returns to its
  level constraint.
- A wall's base can be attached to a floor.

Next: recipes (2-how-to.md), the rules (3-reference.md) and why (4-explanation.md).
