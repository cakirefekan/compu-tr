---
title: Boolean operations
slug: boolean-operations
summary: Union, difference and intersection: thinking of solids as sets, and why they must be closed.
---
In 3D modelling you think of a solid as the set of points it fills; the three basic operations on two solids are the union, the difference and the intersection of those sets.

## The three operations

- **Union:** every point inside one solid or the other. Two boxes become one solid; the volume where they overlap counts once. So the union's volume is the sum of the volumes less the overlap.
- **Difference:** the points inside the first and not inside the second. The order matters: taking B from A is not taking A from B. A window opening in a wall, a courtyard in a mass, a hole in a part are made this way.
- **Intersection:** the points inside both solids. Only what they share is left: where two masses overlap, or the common volume of a form drawn from two directions.

## In architecture

In massing, boolean operations work like a design language: a wing is added to a block (union), a courtyard or a passage is carved out (difference), a building is cut to the volume its site allows (intersection). Architectural tools do the same by themselves: when a window goes into a wall, the tool takes the window's opening out of the wall.

## Why closed solids

An operation has to know *inside* from *outside*. It can know that only in a **closed** solid: a watertight solid with no holes or open edges, where every edge is shared by exactly two faces. An open surface (a single plane, a box with a face deleted) has no inside and outside, so it cannot be joined or carved. 3d.compu.tr says in the panel whether a solid is closed; when it is, it calls it "ready for 3D printing and booleans".

## Letting the cutter stand out

Rather than laying a face of the cutting solid exactly on a face of the solid it cuts, it is a good habit to let it stand out a little (as the tutorial's courtyard stands out 1 m below and above): the question of which side stays at the boundary of the two faces never comes up.
