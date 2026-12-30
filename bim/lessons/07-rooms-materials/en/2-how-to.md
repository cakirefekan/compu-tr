---
lesson: 07-rooms-materials
kind: how-to
lang: en
title: "How to: materials of elements and layers, room boundaries"
objectives: [K12.d, K07.d]
terms: [room, room-separation, area, material, layer]
minutes: 10
tool: bim.compu.tr
---

# How to: materials of elements and layers, room boundaries

Short recipes. Why it works this way is in 4-explanation.md, every parameter in 3-reference.md.

## Give one layer of a wall, floor, ceiling or roof another material

Select an element of the type › **Edit type…** › **Layers** › that row's **Material** › **Apply**. Every element of
the type changes. For only some of them: **Duplicate** the type first and give those elements the new type.

## Give a door, window, column, component, stair, ramp or railing another material

Select it › **Edit type…** › **The type's values** › **Material** (a window has **Glass material** and **Frame
material**) › **Apply**. To change only this element: duplicate the type, change the material there, then choose the
new type in the element's **Type** selector (with the element selected, **Give the new type to the selected elements**
comes ticked after **Duplicate**, and **Apply** does it for you).

## See which materials the project has

The Project panel's **Materials** list. To add one, duplicate a similar material there (⧉, **Duplicate the material**) and
rename it (✎).

## Split a room without a wall

**Room boundary** › click one end on a wall › click the other end on the opposite wall. The room shrinks to the
line; place a second **Room** on the other side.

## Move a boundary between two rooms

Select the room boundary › **Move** (or type its **Start** and **End** in **Shape**). Both rooms are worked out
again; their names and numbers stay.

## Join two rooms again

Select the room boundary › **Delete**. Both rooms then lie in one space: the one placed first keeps the area,
the other shows **Redundant room**, and each warns "Another room is in the same enclosed region": delete one of the
two rooms.
