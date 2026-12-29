---
lesson: 07-rooms-materials
kind: reference
lang: en
title: "Reference: material parameters, layers, room separation lines"
objectives: [2.4.d, 1.7.d, 2.4.b]
minutes: 10
tool: bim.compu.tr
---

# Reference: material parameters, layers, room separation lines

(T) type, (I) instance. The last column is the BimApp 2026 help's name or method (sources.md A53–A60); empty where it
was not verified.

## Where materials live

| Element | Material parameter(s) | Scope | In BimApp (A54) |
|---|---|---|---|
| wall, floor, ceiling, roof | each layer's material, in the type's **Layers** | T | for a wall, a physical parameter: *Structure* › *Edit Assembly* › *Material* column |
| door | Material (frame and leaf) | T | a type or instance material parameter, depending on the family |
| window | Glass material, Frame material | T | (as for doors) |
| column, component | Material | T | (as for doors) |
| stair, ramp, railing | Material | T | (ramp: *Ramp Material*, A50) |

No built-in material parameter is an instance parameter in this tool. A family parameter of kind **Material** can be
added to a loadable family (**Family parameters and formulas**), but it only carries a value (written to IFC in
`compu_Parameters`): it does not change the body's material or the IFC material.

## The project's materials

Concrete, Brick, Plaster, Screed, Timber, Glass, Steel, Insulation, Gypsum board (each with a colour). A loadable
family brings its materials with it when loaded; a material already in the project is reused. Materials cannot be
added, renamed or duplicated in the interface yet.

## Room separation line

| | |
|---|---|
| Made with | **Separation line**: two clicks |
| Parameters | **Level** (I): the plan's level |
| Shape | **Start**, **End** (x, y) in the **Shape** block |
| Bounds | the rooms on its level, always (it has no **Bounds rooms** switch) |
| Plan | a dashed line |
| IFC | not written; the rooms' areas carry its effect |
| In BimApp (A57–A59) | *Room Separation Line*; room-bounding; visible in plan and 3D views |

## Rooms and the area they get

The room's boundary is the smallest closed loop around its point made of the room-bounding walls' finish faces,
room-bounding columns' outlines and separation lines on its level. With walls on their centre lines, the line at
x = 600 and walls 23 cm thick (11.5 cm each side):

| Room | Width | Depth | Area |
|---|---|---|---|
| Living | 600 − 11.5 = 588.5 cm | 600 − 23 = 577 cm | 33.96 m² |
| Kitchen | 1000 − 11.5 − 600 = 388.5 cm | 577 cm | 22.42 m² |

Two rooms in one enclosed region: both carry the warning "Another room is in the same enclosed region". The room
placed first keeps the area; the other is a redundant room: its area, perimeter and volume are 0, its tag and its
schedule area cell say **Redundant room**, so a schedule total counts the region once, and the IFC writes no area
quantities for it. (Which room keeps the area is our rule: the page says only "one room".)

> **In BimApp this is called…** *Multiple Rooms Are in the Same Enclosed Region*: "The correct area and perimeter will be assigned to one room", and "the others will display “Redundant Room.”" So BimApp counts the area once; so does
> this tool.
> https://example.invalid/removed-link

## In IFC

| Tool | IFC4 (sources.md C) |
|---|---|
| a layer's material | IfcMaterialLayer.Material → IfcMaterial (Name) in the type's IfcMaterialLayerSet |
| an element's material | IfcMaterial, attached to the type with IfcRelAssociatesMaterial |
| rooms | IfcSpace, Name = number, LongName = name, Qto_SpaceBaseQuantities.NetFloorArea |
