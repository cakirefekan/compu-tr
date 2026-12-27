---
title: Faces, edges and solids
slug: faces-edges-solids
summary: Why a 3D model is made of faces, and what being "closed" means.
---
The box you see on the screen is not really a solid thing: it is a shell made of six flat faces. A computer keeps a model as **vertices** (points), the **edges** joining them and the **faces** the edges enclose. This is called a mesh.

## A closed shell, a solid object

If the shell has no hole, and every edge joins exactly two faces, the shell separates an inside from an outside. The volume of such a model can be worked out, it can be 3D printed, and it can be joined with or cut from another solid. Delete a face and the model is left open: on the screen it still looks like a box, but it is no longer a solid.

## Why flat faces?

Curved surfaces too (like the side of a cylinder) are drawn approximately with many small flat faces. Sums with flat faces are easy and fast: where a face looks (its normal), its area, where it meets another face can be found exactly. That is also why Push/pull works: it moves a face along its normal and stretches the faces beside it to follow.

## In architectural models

A wall, a slab or a column is a closed shell too. Cutting a door is taking a box away from a wall (a boolean difference). As long as the shells are closed, these operations always give a consistent result.
