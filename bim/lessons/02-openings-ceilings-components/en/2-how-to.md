---
lesson: 02-openings-ceilings-components
kind: how-to
lang: en
title: "How to: wall openings, shafts, ceilings, components"
objectives: [K02.c, K03.b, K04, K03.d]
terms: [opening, shaft, ceiling, component, base-constraint, top-constraint, offset, host, sill-height]
minutes: 15
tool: bim.compu.tr
---

# How to: wall openings, shafts, ceilings, components

Short recipes. The parameters are in 3-reference.md, the reasons in 4-explanation.md.

## Cut a rectangular hole in a wall

1. In the plan of the wall's base level choose **Opening** and click on the wall where the hole's middle should be.
2. In **This element's values** set **Width**, **Height** and **Sill height** (from the wall's base level).
3. If it says "The opening goes beyond the wall", the hole is wider or higher than the wall: make it smaller or lower.

For a door or a window use **Door** or **Window** instead: they cut their own opening and fill it.

## Cut a shaft through several floors

1. In a plan choose **Shaft**, then **Rectangle** (two corners) or **Polygon** (corners, then the first point again or
   Enter).
2. In **This element's values** set **Base level** and **Base offset**, **Top level** and **Top offset**.
3. Check: a floor, ceiling or roof is cut only if its body overlaps the height between the shaft's base and top. A shaft that starts
   exactly on a floor's top face does not cut that floor; give it a negative **Base offset**.
4. If it says "The shaft touches the element's edge and does not cut it", the shaft runs over the element's
   boundary: move it fully inside, or change the element's boundary.

## Put a ceiling in a room

- **Automatically:** **Ceiling** › **From a room (click)** › click inside a space closed by walls.
- **By sketch:** **Ceiling** › **Rectangle** or **Polygon** › draw the boundary.

Then set **Height above level** (its lower face). If the click says "No space enclosed by walls here", the walls do
not close a ring: look for a gap, or a wall whose **Bounds rooms** is cleared.

## Change a ceiling's or floor's boundary after placing it

Select it › the **Shape** group › change a corner's x or y, add a point after one (+), or remove one (×).

## Place a piece of furniture

1. If the family is not in the project: in the Project panel, under **Families and types** › **Load from library…**, click it.
2. Open the plan of the level it stands on, choose **Component**, pick the type in the **Type** selector, click.
3. In **This element's values**: **Rotation** to turn it, **Offset** to lift it above its level; **Level** to move it to
   another level.
4. To change its size for every copy, change the type (**Edit type…**); for one copy only, duplicate the type first.
