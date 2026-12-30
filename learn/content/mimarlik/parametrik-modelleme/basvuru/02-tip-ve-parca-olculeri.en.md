---
title: Type and piece sizes
slug: type-and-piece-sizes
summary: For each kind of object, which size belongs to the type and which to the object itself; the row syntax.
---
When a size of the type is changed, the tool asks about scope (**Just this** or **All of this type**). It does not ask for sizes of the object itself.

| Object | Of the type | Of the object itself |
|---|---|---|
| Wall | Thickness | Length (on a straight wall), height, the line drawn (axis, left face, right face) |
| Slab | Thickness | Outline (by drawing) |
| Room | | Height, outline |
| Column | Width, depth | Height |
| Window | Width, height, sill height, frame width, depth, panes | Its place in the wall (distance to the left and right ends) |
| Door | Width, height | Its place in the wall |
| Stairs | | Shape (straight, L, U), number of risers, width, landing |
| Roof | | Form (flat, shed, gable, hip), pitch, overhang, thickness, parapet |
| Storey | | Floor to floor, floor level |

## Twins

| Action | Result |
|---|---|
| **Duplicate** | A twin of the selection comes beside it |
| **Copy storey on top** | Twins of what is in the storey come to the storey above |
| **Make twins** | The objects selected later take the shape and type of the one selected first |
| Changing a size of the type with **Just this** | The object splits off into a type of its own |

## Row

After moving a copy, in the **Value** box:

| Typed | Result |
|---|---|
| `x4` | Four copies, the moved one included, at the same step; five objects with the original |
