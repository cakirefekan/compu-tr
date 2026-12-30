---
lesson: 07-rooms-materials
kind: reference
lang: en
title: "Reference: material parameters, layers, room boundaries"
objectives: [K12.d, K07.d, K12.b]
terms: [room, room-separation, area, material, layer]
minutes: 10
tool: bim.compu.tr
---

# Reference: material parameters, layers, room boundaries

(T) type, (I) instance.

## Where materials live

| Element | Material parameter(s) | Scope |
|---|---|---|
| wall, floor, ceiling, roof | each layer's material, in the type's **Layers** | T |
| door | Material (frame and leaf) | T |
| window | Glass material, Frame material | T |
| column, component | Material | T |
| stair, ramp, railing | Material | T |

Built-in material parameters are type parameters at first. In a loadable family (door, window, column, component)
the material parameter's **Type / instance** can be switched to instance on the **Family parameters and formulas**
tab: each element then has its own material, and the body and the IFC use it. A new family parameter of kind
**Material** only carries a value (written to IFC in `compu_Parameters`): it does not change the body's material or
the IFC material.

## The project's materials

Concrete, Brick, Plaster, Screed, Timber, Glass, Steel, Insulation, Gypsum board (each with a colour). A loadable
family brings its materials with it when loaded; a material already in the project is reused. Under **Materials** in
the Project panel a material can be duplicated (a new, unique name and the same colour), renamed and given another
colour.

## Room boundary

| | |
|---|---|
| Made with | **Room boundary**: two clicks |
| Parameters | **Level** (I): the plan's level |
| Shape | **Start**, **End** (x, y) in the **Shape** group |
| Bounds | the rooms on its level, always (it has no **Bounds rooms** switch) |
| Plan | a dashed line |
| IFC | not written; the rooms' areas carry its effect |

## Rooms and the area they get

The room's boundary is the smallest closed loop around its point made of the room-bounding walls' finish faces,
room-bounding columns' outlines and room boundaries on its level. With walls on their centre lines, the line at
x = 600 and walls 23 cm thick (11.5 cm each side):

| Room | Width | Depth | Area |
|---|---|---|---|
| Living | 600 − 11.5 = 588.5 cm | 600 − 23 = 577 cm | 33.96 m² |
| Kitchen | 1000 − 11.5 − 600 = 388.5 cm | 577 cm | 22.42 m² |

Two rooms in one enclosed region: both carry the warning "Another room is in the same enclosed region". The room
placed first keeps the area; the other is a redundant room: its area, perimeter and volume are 0, its tag and its
schedule area cell say **Redundant room**, so a schedule total counts the region once, and the IFC writes no area
quantities for it. (Which room keeps the area is the tool's rule.)

## In IFC

| Tool | IFC4 |
|---|---|
| a layer's material | IfcMaterialLayer.Material → IfcMaterial (Name) in the type's IfcMaterialLayerSet |
| an element's material | IfcMaterial, attached to the type with IfcRelAssociatesMaterial |
| rooms | IfcSpace, Name = number, LongName = name, Qto_SpaceBaseQuantities.NetFloorArea |
