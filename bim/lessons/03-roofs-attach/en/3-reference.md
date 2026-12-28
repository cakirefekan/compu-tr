---
lesson: 03-roofs-attach
kind: reference
lang: en
title: "Reference: footprint roofs, roof edges, attaching walls"
objectives: [1.3.c, 1.1.c, 1.3.d]
minutes: 15
tool: bim.compu.tr
---

# Reference: footprint roofs, roof edges, attaching walls

(T) type, (I) instance, (RO) read-only. Lengths in cm, angles in degrees. The last column is the name in the BimApp
2026 help where it was verified (sources.md); empty where it was not.

## Roof (footprint)

System family *Roof*, type *Timber 20* (one 20 cm timber layer).

| Parameter | Scope | Meaning | In BimApp |
|---|---|---|---|
| Bottom level | I | the level the roof belongs to | Base Level |
| Base offset | I | up/down from that level: the height of the roof's eaves (an edge's outer line) | Base Offset From Level |
| Slope | I | sets the slope of every slope-defining edge at once; 0° ≤ slope < 90° | Slope |
| Bounds rooms | I | | Room Bounding |
| Area, Volume | I (RO) | the sloping area; the volume | Area, Volume |
| Layers, Thickness (RO) | T | top to bottom | Thickness |

## A roof edge (the Shape block)

| Setting | Meaning | In BimApp |
|---|---|---|
| x, y of its corner | where the edge starts; it ends at the next corner | |
| Defines slope | the roof rises from this edge | Defines Roof Slope |
| Slope | its pitch | Slope |
| Overhang | how far the eave stands out from the edge, horizontally | Overhang |

Forms: no sloping edge → flat; one → shed; two opposite → gable; every edge → hip (on a rectangle). Other footprints
that the tool can roof: orthogonal L, T, U and plus shapes; otherwise "This roof shape cannot be made: split it into
two roofs".

## From walls

| | |
|---|---|
| Edges | along the walls' outer finish faces, or their outer core faces with **Extend into the wall, to its core** |
| Overhang | the toolbar's value, on every edge; then per edge in the Shape block |
| Height | the walls' top: their top level and top offset, or their base plus free height |
| Walls | a closed ring; clicked once, the ring is followed (each end meeting exactly one other wall) |

## Wall attachment

| Setting | Scope | Meaning | In BimApp |
|---|---|---|---|
| Top attached to | I | a floor, ceiling or roof; the wall's top follows its lower face along the wall | Attach Top/Base (Top) |
| Base attached to | I | a floor; the wall's base follows its upper face | Attach Top/Base (Base) |
| Top attached, Base attached | I (RO) | yes while attached | Top is Attached, Base Is Attached |

Rules: one host for the top, one for the base. Choosing **—** detaches; the wall returns to its **Top level** / **Base
level** and offsets. Deleting the host releases the wall. Other categories are refused ("A wall attaches only to a
floor, ceiling or roof"). Only one wall is attached at a time (BimApp: several selected walls together).

## In IFC4

| Here | IFC4 |
|---|---|
| Roof | IfcRoof, PredefinedType FLAT_ROOF, SHED_ROOF, GABLE_ROOF, HIP_ROOF or FREEFORM from its edges; it aggregates one IfcSlab (ROOF) per sloping face (IfcRelAggregates) |
| A roof face's pitch | Pset_SlabCommon.PitchAngle on each roof slab |
| Attached wall | an IfcWall whose body has the attached shape (the gable wall's triangle) |

> **In BimApp this is called…** the names in the last columns.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
