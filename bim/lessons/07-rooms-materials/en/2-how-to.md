---
lesson: 07-rooms-materials
kind: how-to
lang: en
title: "How to: materials of elements and layers, room separation lines"
objectives: [2.4.d, 1.7.d]
minutes: 10
tool: bim.compu.tr
---

# How to: materials of elements and layers, room separation lines

Short recipes. Why it works this way is in 4-explanation.md, every parameter in 3-reference.md.

## Give one layer of a wall, floor, ceiling or roof another material

Select an element of the type › **Edit type** › **Layers** › that row's **Material** › **Apply**. Every element of
the type changes. For only some of them: **Duplicate** the type first and give those elements the new type.

## Give a door, window, column, component, stair, ramp or railing another material

Select it › **Edit type** › **Type parameters** › **Material** (a window has **Glass material** and **Frame
material**) › **Apply**. To change only this element: duplicate the type, change the material there, then choose the
new type in the element's **Type** selector (with the element selected, **Give the new type to the selected elements**
comes ticked after **Duplicate**, and **Apply** does it for you).

## See which materials the project has

The project tree's **Materials** list. To add one, duplicate a similar material there (⧉, **Duplicate the material**) and
rename it (✎).

## Split a room without a wall

**Separation line** › click one end on a wall › click the other end on the opposite wall. The room shrinks to the
line; place a second **Room** on the other side.

## Move a boundary between two rooms

Select the separation line › **Move** (or type its **Start** and **End** in **Shape**). Both rooms are worked out
again; their names and numbers stay.

## Join two rooms again

Select the separation line › **Delete**. Both rooms then lie in one space: the one placed first keeps the area,
the other shows **Redundant room**, and each warns "Another room is in the same enclosed region": delete one of the
two rooms.

> **In BimApp this is called…** *Apply a Material by Element Parameter* (instance, type, or a layer in *Edit
> Assembly*); the *Material Browser*; *Room Separation Line*.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
