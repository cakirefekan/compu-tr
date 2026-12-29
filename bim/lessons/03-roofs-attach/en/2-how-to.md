---
lesson: 03-roofs-attach
kind: how-to
lang: en
title: "How to: footprint roofs, gables and sheds, attached walls"
objectives: [1.3.c, 1.1.c, 1.3.d]
minutes: 15
tool: bim.compu.tr
---

# How to: footprint roofs, gables and sheds, attached walls

Short recipes. The rules are in 3-reference.md, the reasons in 4-explanation.md.

## Put a roof on a ring of walls

1. Open the plan of the level the walls stand on. **Roof** › **From walls**.
2. Set **Slope** and **Overhang** above the plan; tick **Extend into the wall, to its core** if the overhang should be
   measured from the walls' core instead of their outer finish face.
3. Click one wall of the closed ring (or pick the walls one by one and press Enter). The roof sits on the walls' top.

If it says "The sketch is not a closed loop", the walls do not close a ring: look for a gap or an extra wall.

## Sketch a roof without walls

**Roof** › **Rectangle** or **Polygon** in the plan of the level it sits on; then set **Bottom level** and **Base
offset** in its **Instance parameters**.

## Make a gable, a shed or a flat roof

Select the roof › **Shape** › on each edge's row tick or clear **Defines slope**:

- **Gable:** two opposite edges slope, the two others do not.
- **Shed:** one edge slopes.
- **Hip:** every edge slopes. **Flat:** none.

If it says "This roof shape cannot be made: split it into two roofs", the footprint is not one the tool can roof:
make two roofs.

## Change the pitch

- All slope-defining edges at once: the roof's **Slope** in **Instance parameters**.
- One edge: its **Slope** in the **Shape** block.

## Change the overhang of one edge

Select the roof › **Shape** › the edge's **Overhang**.

## Make a wall reach the roof (or a floor, or a ceiling)

Select the wall › **Attachment** › **Top attached to** › the roof. To release it: **—**. A base attaches only to a floor
(**Base attached to**). Several selected walls attach together.

> **In BimApp this is called…** *Roof by Footprint*, *Defines Roof Slope*, *Overhang*, *Extend into wall (to core)*,
> *Attach Top/Base* and *Detach Top/Base*.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
