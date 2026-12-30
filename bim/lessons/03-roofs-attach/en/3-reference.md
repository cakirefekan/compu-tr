---
lesson: 03-roofs-attach
kind: reference
lang: en
title: "Reference: footprint roofs, roof edges, attaching walls"
objectives: [K03.c, K01.c, K03.d]
terms: [roof, slope, overhang, attach, core, constraints]
minutes: 15
tool: bim.compu.tr
---

# Reference: footprint roofs, roof edges, attaching walls

(T) type, (I) instance, (RO) read-only. Lengths in cm, angles in degrees.

## Roof (footprint)

System family *Roof*, type *Timber 20* (one 20 cm timber layer).

| Parameter | Scope | Meaning |
|---|---|---|
| Bottom level | I | the level the roof belongs to |
| Base offset | I | up/down from that level: the height of the roof's eaves (an edge's outer line) |
| Slope | I | sets the slope of every slope-defining edge at once; 0° ≤ slope < 90° |
| Bounds rooms | I | |
| Area, Volume | I (RO) | the sloping area; the volume |
| Layers, Thickness (RO) | T | top to bottom |

## A roof edge (the Shape block)

| Setting | Meaning |
|---|---|
| x, y of its corner | where the edge starts; it ends at the next corner |
| Defines slope | the roof rises from this edge |
| Slope | its pitch |
| Overhang | how far the eave stands out from the edge, horizontally |

Forms: no sloping edge → flat; one → shed; two opposite → gable; every edge → hip (on a rectangle). Other footprints
that the tool can roof: orthogonal L, T, U and plus shapes; otherwise "This roof shape cannot be made: split it into
two roofs".

## From walls

| | |
|---|---|
| Edges | along the walls' outer finish faces, or their outer core faces with **Extend into the wall, to its core** |
| Overhang | the value in the tool options under the drawing, on every edge; then per edge in the Shape block |
| Height | the walls' top: their top level and top offset, or their base plus free height |
| Walls | a closed ring; clicked once, the ring is followed (each end meeting exactly one other wall) |

## Wall attachment

| Setting | Scope | Meaning |
|---|---|---|
| Top attached to | I | a floor, ceiling or roof; the wall's top follows its lower face along the wall |
| Base attached to | I | a floor; the wall's base follows its upper face |
| Top attached, Base attached | I (RO) | yes while attached |

Rules: the top can follow several floors, ceilings and roofs: **Attach the top to one more** adds a host, each one
listed under **Top also attached to** has its own **detach**, and **Detach all** frees top and base. Each part of the
top follows the host it lies under; where two hosts overlap the wall, it follows the lower one. The base takes one floor. Choosing **—** detaches; the wall returns to its **Top level** / **Base
level** and offsets. Deleting the host releases the wall. Other categories are refused ("A wall attaches only to a
floor, ceiling or roof"). Several selected walls are attached together (tutorial step 4).

## In IFC4

| Here | IFC4 |
|---|---|
| Roof | IfcRoof, PredefinedType FLAT_ROOF, SHED_ROOF, GABLE_ROOF, HIP_ROOF or FREEFORM from its edges; it aggregates one IfcSlab (ROOF) per sloping face (IfcRelAggregates) |
| A roof face's pitch | Pset_SlabCommon.PitchAngle on each roof slab |
| Attached wall | an IfcWall whose body has the attached shape (the gable wall's triangle) |
