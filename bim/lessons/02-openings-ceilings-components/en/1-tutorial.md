---
lesson: 02-openings-ceilings-components
kind: tutorial
lang: en
title: "Openings, a shaft, a ceiling and furniture: fitting out one room"
objectives: [K02.c, K03.b, K04, K03.d]
terms: [opening, shaft, ceiling, component, base-constraint, top-constraint, offset, host, sill-height]
minutes: 50
tool: bim.compu.tr
---

# Openings, a shaft, a ceiling and furniture: fitting out one room

In this lesson you take a plain 8 × 6 m room with two levels and fit it out: a hole in a wall (a serving hatch), a
shaft that goes down through both floors and the ceiling, a suspended ceiling found from the walls by itself, and two
pieces of furniture. On the way you will see which element cuts which, and how far.

Keep to the sizes given: at the end you export the room, and the lesson file check looks for these elements in the
IFC file.

You need: a browser tab with bim.compu.tr. Lesson 01 helps but is not required. Time: about 50 minutes.

## 1. The room: four walls with one rectangle

1. **File menu** › **New project**; then **File menu** › **Project information…**: **Project name** `L02 Room`, **Length unit** **cm**, **OK**.
2. In the **Level 0** plan choose **Wall**, the **Rectangle** mode and the type **Basic wall: Brick 19 + plaster
   2+2** (23 cm). Click (0, 0), then the opposite corner (800, 600). The status bar shows where the pointer is; clicks
   snap to 5 cm.
3. Four walls appear at once. The tool draws them clockwise, so their exterior side faces out, and each one gets
   **Level 1** as its **Top level**.

A rectangle is one of the sketch tools; a line chain (**Line**) and a closed **Polygon** are the others you will use.
Arcs come in step 8 (and 3-reference.md).

## 2. Two floors, two ways

1. Still in **Level 0**: **Floor**, the **From walls** mode, type **Floor: RC 15 + screed**. Click one of the walls:
   the floor follows the ring of walls. Select it: its **Area** is about 51.27 m², because a floor made from walls runs
   to their outer finish faces (823 × 623 cm).
2. Click **Level 1** under **Floor plans**. The walls do not show in this plan: they stop at Level 1, below the plan's
   cut. Choose **Floor**, the **Rectangle** mode, and click (0, 0) and (800, 600). This floor's **Area** is 48.00 m².

You now have a floor at ±0 and one at +300, both of them in the way of the shaft to come.

## 3. A hole in a wall

1. Back to the **Level 0** plan. Choose **Opening** in **All** (at the bottom of the left rail) and move over the south wall (the one along
   y = 0): an outline shows where the hole will go. Click near (200, 0).
2. The opening is selected. In its **This element's values** set **Width** to 100, **Height** to 120 and **Sill height**
   to 90. Look at it in **3D**: a hole from 90 to 210 cm. Its place along the wall is in the **Shape** group:
   set **Along the wall** (its centre's distance from the wall's start) to `200`.
3. Select the south wall: its **Area** went from 24.00 to **22.80 m²**. The opening is hosted by the wall; it cuts the
   wall and nothing fills it.

Break it on purpose: set the opening's **Height** to 250. The warning says "The opening goes beyond the wall"
(90 + 250 = 340 cm, the wall is 300 cm). Set it back to 120.

## 4. A shaft through the floors

1. In the **Level 0** plan choose **Shaft**, the **Rectangle** mode, and click (500, 400) and (600, 500): a 1 × 1 m
   shaft.
2. The shaft is selected. Read its **This element's values**: **Base level** **Level 0**, **Base offset** −50, **Top
   level** **Level 1**, **Top offset** 0. It reaches from 50 cm under ±0 up to +300.
3. Select the two floors one after the other: the lower one's **Area** is now about 50.27 m², the upper one's 47.00
   m². One shaft cut both, because both lie between its base and its top.

Find the limits:

- Set the shaft's **Base offset** to 0. The lower floor's area returns to 51.27 m²: a shaft that starts exactly at the
  floor's top face does not pass through the floor. That is why the tool starts a new shaft 50 cm under its base
  level. Set it back to −50.
- Set **Top offset** to −30 (top at +270). The upper floor, which lies between +280 and +300, is no longer cut. Set it
  back to 0.

## 5. A ceiling, found from the walls

1. In the **Level 0** plan choose **Ceiling**, the **From a room (click)** mode and the type **Ceiling: Suspended 2**.
2. Click anywhere inside the room. The tool finds the closed ring of walls around the point and puts a ceiling inside
   it, on the walls' inner faces.
3. Select the ceiling: **Level** **Level 0**, **Height above level** 260 (its lower face), **Thickness** 2 cm. Its
   **Area** is about **43.83 m²**: 777 × 577 cm makes 44.83 m², less 1.00 m² that the shaft cut out, because 260 lies
   between the shaft's base and top.
4. Set the shaft's **Top offset** to −50 (top at +250): the ceiling is whole again (44.83 m²), and so is the upper
   floor. Set it back to 0: both are cut again.

An automatic ceiling looks only at walls. Try it: choose **Room boundary** and draw a line across the room from
(400, 0) to (400, 600); then select the ceiling, **Delete** it, and place it again with **From a room (click)**,
clicking left of the line. The ceiling still fills the whole room: a room boundary divides rooms, not ceilings. Delete the room boundary.

The other way is a sketch: the same **Ceiling** tool with **Rectangle** or **Polygon**, for a ceiling that covers only
part of a room (3-reference.md).

## 6. Furniture: two components

1. In the **Level 0** plan choose **Component**. The first time, the tool loads the **Table** family from its library
   by itself; the **Type** selector shows **Table: 160 × 80 cm**. Click (300, 300).
2. In the table's **This element's values** set **Rotation** to 90. **Level** is **Level 0**, **Offset** 0: the table
   stands on the level.
3. Load a second family: in the Project panel, under **Families and types** › **Load from library…**, click **Component: Box**. It moves up into
   **Families and types**.
4. Click **Level 1** under **Floor plans**, choose **Component**, the type **Box: 60 × 60 cm**, and click (200, 200).
   The box stands on Level 1 (**Level** **Level 1**).
5. Try **Offset**: 40 lifts the box 40 cm above its level (see it in **3D**). Set it back to 0.

A component is a loadable family placed freely on a level; nothing hosts it. Its size is in its type (**The type's
values**: **Width**, **Depth**, **Height**), its place in its instance (**Level**, **Offset**, **Rotation**).

## 7. Save and export IFC4

**File menu** › **Save to file**, then **File menu** › **Download IFC**. In the IFC4 file: the opening as an IfcOpeningElement that voids the south wall and
is filled by nothing; the shaft as one IfcOpeningElement for each element it cuts (two floors and the ceiling); the
ceiling as an IfcCovering of kind CEILING; the table and the box as IfcFurniture, each in its own storey. Drop the file on
the lesson file check page (`app/check/?lesson=02`): it looks for exactly these and lists what does not match yet
(4-explanation.md). The file does not leave your computer.

## 8. Practice: arcs and keys (a new project, not exported)

**File menu** › **Save to file** this room first. Then **New project**: an empty project for practice.

1. Choose **Wall**, the **Line** mode, and tick **Arc**. Click (0, 0), then (400, 0): the arc's start and end. Move
   the pointer up: the preview bends toward it. Click (200, 100): the arc passes through that point. The wall is one
   wall whose location line is an arc: select it later and its properties show **Arc (bulge)**, with a handle at the
   arc's middle in the plan.
2. **Arc** stays ticked, so the next piece is an arc too. Click (400, 400) as its end, then type `300` and press
   Enter: an arc of radius 300 cm, bulging toward the pointer. (A radius under half the chord gives no arc; the status
   line says so.)
3. Untick **Arc**. Hold Shift and move the pointer around: the next wall stays horizontal or vertical. Click to place
   it. With the pointer near a corner where several points are close, press Tab: the snap steps to the next point
   (Shift+Tab goes back).
4. Press Esc: the sketch is dropped. Press Esc again: the tool closes.
5. Choose **Select**, point at one of the curved walls and press Tab: the walls joined to it are highlighted as a
   chain. Click: all of them are selected. Press Esc.
6. Select one straight wall and tap the Space bar: it flips about its location line.
7. Press **Help** › **Shortcuts** to see every key the tool uses. Alt and PageUp have no job in this tool.

## What you learned

- A wall opening is hosted by a wall and cuts only that wall; nothing fills it.
- A shaft is not hosted: it cuts every floor, ceiling and roof between its base and its top, and only those.
- An automatic ceiling takes its boundary from the walls around a point; a sketched ceiling from the lines you draw.
- A component is placed freely on a level; its type holds its size, the instance its level, offset and rotation.
- Rectangle, polygon, arc and pick-walls are sketch tools; Shift keeps a line horizontal or vertical, Tab steps
  through snaps and chains, Esc drops a sketch.

Next: recipes (2-how-to.md), every parameter (3-reference.md) and why (4-explanation.md).
