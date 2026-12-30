---
lesson: 07-rooms-materials
kind: tutorial
lang: en
title: "Two rooms without a wall between them, and materials"
objectives: [K12.d, K07.d, K12.b]
terms: [room, room-separation, area, material, layer]
minutes: 40
tool: bim.compu.tr
---

# Two rooms without a wall between them, and materials

In this lesson you build a 10 × 6 metre box whose walls are plastered outside and finished with gypsum board inside:
one layer of the wall type gets another material. Inside it you make a living room and a kitchen with no wall between
them, only a room boundary. Last, a door of its own type gets a timber material.

Keep to the same sizes: at the end you export the model, and the lesson file check reads the rooms' areas and the
materials.

You need: a browser tab with bim.compu.tr. Time: about 40 minutes.

## 1. A new project

**File menu** › **New project**; then **File menu** › **Project information…**: **Project name** `L07 Rooms`, **Length unit** **cm**, **OK**. Show the **Level 0** plan. Under **Materials** at the
bottom of the Project panel you see the project's materials: **Concrete**, **Brick**, **Plaster**, **Gypsum board**,
**Timber** and others.

## 2. One layer, another material

1. In the Project panel, under **Families and types** › **Wall**, press **…** next to **Brick 19 + plaster 2+2**. In the **Type editor**:
   **Duplicate**, name `L07-WALL`, **OK**.
2. On the **Layers** tab the rows go from the exterior to the interior: **Finish 1** **Plaster** 2 cm,
   **Structure** **Brick** 19 cm (the core), **Finish 1** **Plaster** 2 cm.
3. In the last row (the interior finish) change **Material** to **Gypsum board**. The thickness stays 2 cm, the total
   23 cm. **Apply**.

Only that layer changed: the outside of the wall is still plaster. A material can belong to a whole element or to one
part of it; for a layered wall, each layer is a part.

## 3. The walls

1. Choose **Wall**, the **Rectangle** mode, type **Basic wall: L07-WALL**.
2. Click (0, 0), then (1000, 600). Four walls go round clockwise, so their exterior side faces out and the gypsum
   board is inside.
3. Select a wall: its **The type's values** show the layer table with **Gypsum board** last.

## 4. One room, then a room boundary

1. Choose **Room** and click inside at (300, 300). Set **Name** to `Living`; **Number** is `1`. **Area** reads about
   56.37 m²: (1000 − 23) × (600 − 23) cm.
2. Choose **Room boundary**. Click (600, 0), then (600, 600). A dashed line crosses the room from wall to wall.
3. Select the room again: **Area** is now about **33.96 m²**: (600 − 11.5) × 577 cm. The room shrank to the line
   because a room boundary bounds rooms like a wall does, though it is not a wall and has no thickness.
4. Choose **Room** and click at (800, 300). The new room's **Number** is `2` by itself; set its **Name** to
   `Kitchen`. Its **Area**: about **22.42 m²**, (988.5 − 600) × 577 cm. The two rooms add up to the first one.

## 5. Move the line, and take it back

1. Select the room boundary and choose **Move** in the selection bar under the drawing. Click (600, 300), move to the left, type `50`, Enter.
2. Both rooms change at once: **Living** about 31.07 m², **Kitchen** about 25.30 m². Their numbers and names stay.
3. **Undo** (Ctrl+Z): the line is back at 6 m and the areas are 33.96 and 22.42 m² again.

The line has no type parameters to speak of and only a **Level**: it is a plan line on one level, and it bounds the
rooms of that level only. Its end points are in the **Shape** group (**Start**, **End**), if you prefer to type them.

## 6. A door of timber

1. Under **Door**, press **…** next to **90 × 210 cm** of **Single door**. **Duplicate**, name `L07-DOOR`, **OK**.
2. On **The type's values**, set **Material** to **Timber**. **Apply**.
3. Choose **Door**, type **Single door: L07-DOOR**, and click on the upper wall (y = 600) near x = 300, in the living
   room. Look at it in **3D**: frame and leaf are timber.

The door's material is a type value: every door of **L07-DOOR** is timber, doors of **90 × 210 cm** are not. In this
tool the built-in materials of doors, windows, columns, stairs, ramps and railings are all type parameters; to give one
element another material, give it another type.

## 7. Save and export IFC4

**File menu** › **Save to file**, **File menu** › **Download IFC**. In the IFC file the wall type's layer set lists Plaster, Brick and Gypsum board; the door
type carries Timber; the two rooms carry their areas. The room boundary itself is not written: the rooms' areas are
what it changed. Drop the file on the lesson file check page (`app/check/?lesson=07`): it reads the two rooms' areas
(the line at 6 m), the interior layer's Gypsum board and the door's Timber, and lists what does not match yet. The
file does not leave your computer.

## What you learned

- A material can be the whole element's (a door) or one part's (a layer of a wall).
- Both are type values here: changing them changes every element of the type.
- A room boundary bounds rooms where there is no wall; moving it changes both rooms at once.

Next: recipes (2-how-to.md), the parameters (3-reference.md) and why (4-explanation.md).
