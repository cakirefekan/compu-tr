---
lesson: 02-openings-ceilings-components
kind: explanation
lang: en
title: "Why does one hole belong to a wall and another to the building?"
objectives: [K02.c, K03.b, K04]
terms: [opening, shaft, ceiling, component, base-constraint, top-constraint, offset, host, sill-height]
minutes: 15
tool: bim.compu.tr
---

# Why does one hole belong to a wall and another to the building?

## Two kinds of hole

A serving hatch in a wall and a shaft for pipes are both holes, but they live differently.

The hatch **belongs to one wall**. It has no meaning without that wall: if the wall moves, the hatch moves with it; if
the wall is deleted, the hatch goes too. That is what *hosted* means, as for doors and windows in lesson 01. Its
position is measured along the wall, its sill from the wall's base level.

The shaft **belongs to the building**. It is a vertical space that crosses several storeys. No single floor owns it:
the floor at ±0, the floor at +300 and the ceiling between them are each cut because they happen to lie in its way.
So the shaft has its own base and top (two levels and two offsets, like a wall's), and it decides by height which
elements it cuts. In the tutorial you moved its top to +270 and the upper floor was whole again; nothing else changed.

The question to ask before cutting: "if this element moved, should the hole go with it?" If yes, it is the element's
opening; if the hole should stay where it is whatever happens to the floors, it is a shaft.

## Why a ceiling looks at walls and not at rooms

A suspended ceiling hangs between walls: it is built from wall to wall. That is why the automatic ceiling looks for
the closed ring of walls around the point you click, and nothing else. A room boundary is a line on paper that
splits one space into two rooms for area schedules; there is no wall there to hang a ceiling from, so the ceiling
ignores it.

When the ceiling is not wall to wall (a bulkhead, a ceiling over half a room), you sketch it instead.

The ceiling's height is measured to its **lower face**: what a person under it sees and what a reflected ceiling plan
shows. A floor is measured to its top face for the same reason, seen from above.

## Why furniture is a component

A table is a complete thing that is brought in, not built on site. It is not hosted (it does not cut or follow a
wall), and it is not a system family made from layers: it is a loadable family, like the doors and windows, with its
size in its type. Its place is its own: a level, an offset above it, a rotation. Two tables of the same type are two
instances; changing the type's **Width** changes both.

## In IFC4

| Here | IFC4 | Why it matters |
|---|---|---|
| Wall opening | an IfcOpeningElement voiding the wall through an IfcRelVoidsElement; no IfcRelFillsElement | the IFC page: an opening "has to be inserted into an IfcElement by using the IfcRelVoidsElement relationship" |
| Shaft | one IfcOpeningElement per element it cuts | IfcRelVoidsElement "is a one-to-one relationship": one opening voids one element |
| Ceiling | IfcCovering, PredefinedType CEILING | a covering "covers some part of another element" |
| Table, box | IfcFurniture in its level's storey | the IFC page describes furniture as complete furnishings, a table or a chair for example |

That is why one shaft in this tool becomes three openings in the file: two floors and the ceiling. A reader that does
not know our shaft still sees three holes, each in its element.

IFC allows a shaft to be written another way too: floors whose bodies already have the hole cut out, with no
opening element. Both are valid IFC, so the lesson file check only warns about the shaft's openings; the ceiling
(IfcCovering) and the furniture (IfcFurniture) are errors when they are missing.
