---
lesson: 01-levels-types
kind: explanation
lang: en
title: "Why types and instances? How do they look in IFC?"
objectives: [K12.b, K12.c, K09.a, K01.b]
terms: [level, level-elevation, grid, project-information, family, type, instance, type-parameter, instance-parameter, wall, wall-type, layer, location-line, floor, door, window, room, formula, material, duplicate-type]
minutes: 15
tool: bim.compu.tr
---

# Why types and instances? How do they look in IFC?

## Making a decision once

In a building the same exterior wall occurs dozens of times. Its layers (plaster, insulation, brick, plaster) are a
**decision**: the designer makes it once. Where each wall stands, how long it is, between which levels it rises, is
each wall's own **situation**. The type gathers the decision in one place; the instance carries the situation.

That has two consequences:

1. **Change is cheap.** Raising the insulation from 5 cm to 8 cm is one change, and a consistent one: no wall is
   forgotten. In step 9 of the tutorial you saw the room's area shrink by itself, because the room too is computed
   from the walls' new faces.
2. **Change is wide.** If one wall is to have other layers, changing the type is wrong: you duplicate the type for that
   wall. "Am I changing this for all of them or only for this one?" is the question asked before every change in BIM.

That is why the tool shows type parameters in a separate block of the properties panel and does not let you change
them there: the type editor warns "Elements that will change: N".

## Category, family, type, instance

- The **category** is what the element is (wall, door, room). It is fixed.
- A **family** is a group of things made by the same geometric rule: "basic wall", "single door". System families
  (wall, floor, level, room) are built into the tool; loadable families (door, window) come from the library.
- A **type** is a named set of values of a family: "L01-EXT", "90 × 210".
- An **instance** is one element standing in the model.

Formulas live in the family: the tutorial's `Opening Area = Width * Height` worked for every type of the family.
Writing a rule once is one step up from making a decision once.

## Why are levels a thing of their own?

Instead of writing a wall's height as "300 cm", saying "from Level 0 to Level 1" ties the wall to a **relation**. When
the height between levels changes (when you moved Parapet to 380 in the tutorial), everything tied to it changes too.
A reference level without a plan serves this as well: a parapet or a railing height is a measure without a plan of its
own.

The same tie explains why deleting a level is a large act: everything constrained to it loses its datum. The tool
refuses the deletion while anything is constrained to the level and names what is: you move those elements to another
level first, so nothing disappears by surprise. The elements belong to the level.

## Why are units so strict?

The sum of two lengths is a length, their product is an area. A formula that breaks this rule was most likely thought
out wrong. This tool rejects a bare number (`Width + 10`): it asks you "10 what?". Guessing the unit would make
the formula agree on the screen but could hide a wrong idea. A unit on every constant is therefore a rule here, so that
it becomes a habit.

## Type and instance in IFC

IFC is an open, shared file format for building models. The distinction you built in this lesson exists in IFC4 too:

| In this tool | In IFC4 |
|---|---|
| The wall type L01-EXT | one **IfcWallType** |
| Four walls | four **IfcWall** |
| "This wall is of this type" | one **IfcRelDefinesByType**: one type, many objects ("a 1-to-N relationship") |
| The type's layers | an **IfcMaterialLayerSet** (each layer an **IfcMaterialLayer**: material and thickness), tied to the type with **IfcRelAssociatesMaterial** |
| How the layers sit on one wall (location line, direction) | an **IfcMaterialLayerSetUsage** on each wall |
| A level (marked as a storey) | an **IfcBuildingStorey** with its `Elevation` |
| A door, a window and the opening they cut | **IfcDoor** / **IfcWindow** and an **IfcOpeningElement**; **IfcRelVoidsElement** ties the opening to the wall, **IfcRelFillsElement** the door to the opening |
| A room | an **IfcSpace**, its area as `NetFloorArea` in **Qto_SpaceBaseQuantities** |
| Type and instance values | property sets (e.g. **Pset_WallCommon**): type values on the type, instance values on the instance |

The IFC documentation says the layer set can go on the type, while the usage is "always assigned to an individual
occurrence object". The rule for properties is the same as ours: when an instance has a property of the same name as
the type, "the occurrence property value overrides the type property value". The type's decision holds; the instance
writes its own situation.

The lesson file check looks at exactly these in the file you export: the storeys and their elevations, a wall type whose name contains
L01-EXT and its layers, four walls of that type, a door and a window filling openings in the walls, a space with an
area, and Pset_WallCommon on the walls.
