---
lesson: 02-openings-ceilings-components
kind: reference
lang: en
title: "Reference: wall openings, shafts, ceilings, components, sketch tools"
objectives: [1.2.c, 1.3.b, 1.4, 1.3.d]
minutes: 15
tool: bim.compu.tr
---

# Reference: wall openings, shafts, ceilings, components, sketch tools

(T) type, (I) instance, (RO) read-only, worked out by the tool. Lengths in cm, areas in m². The last column is the
name in the BimApp 2026 help where it was verified (sources.md); empty where it was not.

## Wall opening

Family *Wall opening* (a system family). Hosted by one wall; cuts that wall only; filled by nothing.

| Parameter | Scope | Meaning | In BimApp |
|---|---|---|---|
| Width | I | the hole's width along the wall | |
| Height | I | the hole's height | |
| Sill height | I | from the host wall's base level to the hole's lower edge | |
| Level | I (RO) | the host wall's base level | |

Rules: the hole must stay inside the wall ("The opening goes beyond the wall" otherwise). Moving or deleting the wall
moves or deletes the opening. Placed in a plan by clicking on the wall (BimApp: drawn in an elevation or section).

## Shaft

Family *Shaft* (a system family). Not hosted. Its boundary is a closed sketch.

| Parameter | Scope | Meaning | In BimApp |
|---|---|---|---|
| Base level, Base offset | I | where the shaft starts | Base Constraint |
| Top level, Top offset | I | where it ends | Top Constraint |

Rules: cuts every floor, ceiling and roof whose body overlaps the height from the shaft's bottom to its top (an
element that only touches it, such as a floor whose top face is exactly at the shaft's bottom, is not cut). A shaft over an element's boundary does not cut that element ("The shaft touches
the element's edge and does not cut it"). The top must be above the bottom ("The shaft's top is not above its
bottom"). New shafts: base the lowest level −50 cm, top the highest level.

## Ceiling

System family *Ceiling*, type *Suspended 2* (one 2 cm gypsum layer).

| Parameter | Scope | Meaning | In BimApp |
|---|---|---|---|
| Level | I | the level it belongs to | Level |
| Height above level | I | the lower face's height above the level (default 260) | Height Offset From Level |
| Bounds rooms | I | part of a room's boundary | Room Bounding |
| Area, Perimeter | I (RO) | after the shafts' cuts | Area, Perimeter |
| Layers, Thickness (RO) | T | bottom-up from the lower face | |

Placing: **From a room (click)** finds the closed ring of walls around the point (walls only); **Rectangle** and
**Polygon** sketch it.

## Component

Loadable families *Table* and *Box* (library). Not hosted.

| Parameter | Scope | Meaning |
|---|---|---|
| Level | I | the level it stands on |
| Offset | I | up/down from the level |
| Rotation | I | degrees, counter-clockwise from the east |
| Width, Depth, Height | T | the body's size |
| Material | T | |

## Sketch tools

| Tool | Elements | How |
|---|---|---|
| Line | walls (a chain), railings | click points; double-click or Esc ends; a typed length + Enter sets the next point |
| Rectangle | walls, floors, ceilings, roofs, shafts | two opposite corners |
| Polygon | floors, ceilings, roofs, shafts | corners; the first point again or Enter closes |
| From walls | floors, roofs | click a wall of a closed ring (the chain is followed), or pick walls one by one and Enter |
| From a room (click) | ceilings | a click inside walls |
| Shape block | after placing | change, add or remove the boundary's points |

A sketch must be a simple closed loop: "The sketch is not a closed loop", "The sketch's edges cross", "The sketch has
a zero length edge or no area". Snaps: wall ends and middles, grid crossings, the sketch's own points, horizontal and
vertical from the last point, then 5 cm.

Arcs: the Arc box in the line, polygon and railing sketches (end, then a point the arc passes through or a typed
radius). A wall drawn with Arc is one wall whose location line is a true arc (**Arc (bulge)** in its properties: the
middle's distance from the chord, 0 straight); floor, ceiling, roof and railing sketches keep an arc as straight
pieces of at most 15°. Trim/Extend, Offset, Align and roofs from walls refuse an arc wall. Pick lines: a boundary from picked grid, wall, separation and slab
lines, each meeting the next. Keys: Shift keeps a line horizontal or vertical; Tab steps through nearby snap points
(Shift+Tab back) and, in Select and From walls, through wall chains; Esc drops the sketch, a second Esc closes the
tool. Not in this tool: circles, picking edges in 3D, and any job for Alt or PageUp (no help page says what they do
in BimApp while sketching).

> **In BimApp this is called…** BimApp draws walls in "arced layouts" too, and its pages speak of "a straight or curved
> wall"; we read this as one curved wall on an arc (no page says so in one sentence). Here too an arc wall is one wall; its length is the arc's length. A ceiling is sketched with *Sketch Ceiling* on the *Modify |
> Place Ceiling* tab: "sketch a closed loop that defines the ceiling boundary", then *Finish Edit Mode*.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## In IFC4

| Here | IFC4 |
|---|---|
| Wall opening | IfcOpeningElement (OPENING) + IfcRelVoidsElement to the wall; no IfcRelFillsElement |
| Shaft | one IfcOpeningElement + IfcRelVoidsElement for each floor, ceiling or roof slab it cuts |
| Ceiling | IfcCovering, PredefinedType CEILING |
| Component | IfcFurniture (Table: TABLE; Box: NOTDEFINED), contained in its level's storey |

> **In BimApp this is called…** The names in the last columns; the sketch tools are on the *Draw* panel ("Pick (Walls,
> Lines, Edges)" options too); Shift: "You can use constraints while you are sketching by pressing Shift as you draw."
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
