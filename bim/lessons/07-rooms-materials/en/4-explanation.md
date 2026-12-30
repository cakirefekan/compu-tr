---
lesson: 07-rooms-materials
kind: explanation
lang: en
title: "Why a material sits on a type, and why a room can end at a line"
objectives: [K12.d, K07.d, K12.b]
terms: [room, room-separation, area, material, layer]
minutes: 10
tool: bim.compu.tr
---

# Why a material sits on a type, and why a room can end at a line

## A material is information, not paint

In a drawing, a material is a hatch or a colour. In a model it is information: the gypsum board on the inside of a
wall is a decision about the wall's build-up, and it is what a quantity take-off, an energy model or a fire check
reads. That is why the tool keeps materials where the decision is: on the wall type's layer, on the door type.

A material can be given in several ways: for a whole category, for a family, through the element's
own material parameter, and by painting a face. The first two are about how a family or a category looks; the third
is the one this lesson practises: the element's own material parameter, either an instance parameter, a type
parameter, or, for a wall, the material column of a layer in the type's layer table. Painting a face is closest to
paint, and it is left out of this tool on purpose.

## Whole element, or a part of it

Objective K12.d asks for another material on an element or on a part of it (our curriculum, objectives.json). A door has one material for frame and leaf here; a window has
two (glass, frame); a layered wall, floor, ceiling or roof has one per layer. Changing the inside finish of a wall is
therefore a change to one layer of one type, and through the type, to every wall of that type. If only the bathroom
walls should be tiled, that is a new wall type, not an exception on a few walls.

A family's author decides whether a material parameter is an instance or a type parameter. In this tool every
built-in material is a type value at first, so the rule is simple: another material means another type. (In a
loadable family the material can be made an instance parameter on the **Family parameters and formulas** tab; use it
when the elements of one type really differ only in their material.) The cost is
a few more types; the gain is that a schedule of types tells you every material in the building.

## A room is a space, not the walls around it

A room is defined by where people are, not by what stands around them. Usually walls draw that line. But a living room
and a kitchen in one open space are still two rooms: they have different names, uses, finishes, perhaps different
requirements. The room boundary is the tool for that: a boundary without a body. A dining area within a living room is
another example.

Because it has no thickness, the line splits the space exactly: the two rooms add up to the room there was before.
Because it is an element, moving it changes both rooms at once, and the rooms keep their names and numbers. And
because it has no body, IFC has nothing to write for it in this tool: what it changed is in the rooms' areas.

## Why a line and not a thin wall

A "wall" of zero thickness would be counted as a wall: in quantities, in IFC, in a model checker. A room boundary
does none of that. It bounds rooms and nothing else, which is why it has no **Bounds rooms** switch: bounding rooms is
all it does.
