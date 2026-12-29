---
lesson: 03-roofs-attach
kind: explanation
lang: en
title: "Why a roof is described by its edges, and why walls are attached to it"
objectives: [1.3.c, 1.1.c]
minutes: 15
tool: bim.compu.tr
---

# Why a roof is described by its edges, and why walls are attached to it

## A roof drawn from below

A builder sets out a pitched roof from its plan: the line of the eaves all round, and for each eave whether a slope
rises from it and how steeply. Where two rising slopes meet you get a ridge or a hip; where an eave does not rise, the
end stays vertical and a gable appears above the wall. A footprint roof is exactly that description: a closed loop of
edges, each with *defines slope*, *slope* and *overhang*. The tool (like BimApp) works out the planes and where they
meet.

That is why turning the hip roof into a gable took two clicks and did not touch the plan: you changed what two edges
say, not the roof's outline. And because every face still sloped at 30° over the same plan, the area stayed the same:
a roof's sloping area is its plan area divided by the cosine of the slope, whatever its form.

## Where the overhang starts

Made from walls, a roof's edges have to start from some face of the wall. BimApp default and this tool's is the
**outer finish face**: the overhang is what the eave stands out beyond the finished wall. With *extend into the wall
(to core)* the edges start from the **outer face of the core**, the structural part (here the brick), and the overhang
is measured from there; with the same 50 cm the eave comes 2 cm closer, the thickness of the plaster. Which one is
right depends on what the drawing dimension means: the eave's projection beyond the finished face, or beyond the
structure that carries the roof.

## Why attach a wall instead of making it taller

You could have typed a top offset to make the east wall reach the ridge. It would be a rectangle: too high at its
ends, poking through the roof, and wrong again the moment the slope changes. An attached wall does not have a height
of its own at the top: its top *is* the underside of the roof, all along the wall. When you set the slope to 35°, the
gable walls followed without being touched.

That is the same idea as constraining a wall to a level (lesson 01), one step further: a relation instead of a number.
The relation can be undone: detached, the wall returns to its level constraint, which it kept all along.

The eaves walls show why you choose which walls to attach. Under a roof whose eave stands out 50 cm, the underside
above the wall's centre line is already about 12 cm above 300 cm; attached, the north wall rose to meet it. Whether
that is right is a design decision (a wall plate, a ring beam), not something the software decides.

BimApp carries the relation further: a wall can attach to several elements, and "only the overlapped part will attach
to the floor". A wall under two roofs of different heights can then follow each one where it lies under it. This tool
does the same for the top (the base keeps one floor). With one floor or ceiling over only part of the wall, only that
part follows its face and the rest keeps the wall's own top; with two roofs each part of the top follows the roof above it, and where both lie over the wall the lower one
wins (our rule, as the page does not say).

## In IFC4

| Here | IFC4 | From the IFC documentation |
|---|---|---|
| The roof | one IfcRoof, its PredefinedType from the edges (GABLE_ROOF here) | GABLE_ROOF: "A roof sloping downward in two parts from a central ridge" |
| Its faces | one IfcSlab (ROOF) per face, aggregated by the IfcRoof (IfcRelAggregates) | "A roof may be aggregated into slabs for each face." |
| The pitch | Pset_SlabCommon.PitchAngle on each roof slab | PitchAngle: "Angle of the slab to the horizontal when used as a component for the roof" |
| An attached wall | an IfcWall whose body is the attached shape | |

The tool's export writes the result (the wall's shape), not the rule that made it. A program that opens the file
sees a gable wall of the right shape, but nothing in our file tells it to keep the wall under the roof if the roof
changes. That is
the difference between the model you work in and the file you exchange.

BimApp default mapping sends roofs to IfcRoof (sources.md A7). Whether BimApp writes the roof's form and the
PitchAngle is not stated on a page we opened, so the mirror task's checker only warns about those two; it requires
the IfcRoof and reads the walls' heights.

> **In BimApp this is called…** *Roof by Footprint*, *Defines Roof Slope*, *Attach Top/Base*.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
