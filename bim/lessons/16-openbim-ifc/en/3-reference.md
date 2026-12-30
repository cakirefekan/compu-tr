---
lesson: 16-openbim-ifc
kind: reference
lang: en
title: "openBIM, IFC and the inspector: reference"
objectives: [K19.a, K19.b, K19.c]
terms: [ifc, spatial-structure, type, material, property-set, quantity-set]
minutes: 10
---

# openBIM, IFC and the inspector: reference

| Term | What it means |
|---|---|
| IFC (Industry Foundation Classes) | an open, international standard for sharing BIM data; ISO 16739-1 |
| schema, FILE_SCHEMA | which IFC version the file is written to: `IFC2X3`, `IFC4`, `IFC4X3_ADD2` |
| entity | a kind of record in the file: `IfcWall`, `IfcPropertySet`, `IfcRelAggregates` |
| attribute | one of an entity's ordered values: GlobalId, Name, ObjectPlacement… |
| GlobalId | each object's 22-character, 128-bit identifier; it should stay the same from export to export |
| spatial structure | `IfcProject` › `IfcSite` › `IfcBuilding` › `IfcBuildingStorey` › `IfcSpace` |
| aggregation | the whole-part relationship (`IfcRelAggregates`): project-site-building-storey-space |
| containment | the storey or space an element is in (`IfcRelContainedInSpatialStructure`) |
| type object | what all occurrences share (`IfcWallType`…), linked to them by `IfcRelDefinesByType` |
| property set | properties with names and values (`IfcPropertySet`); on a type or an occurrence; the `Pset_` prefix is for the standard's own sets |
| quantity set | values derived from measurements (`IfcElementQuantity`): length, area, volume |
| opening | an `IfcOpeningElement` that voids an element (`IfcRelVoidsElement`); a door fills it (`IfcRelFillsElement`) |

## Versions (2026-12-30)

| Name | FILE_SCHEMA | Status |
|---|---|---|
| IFC 4.3.2.0 (IFC 4.3 ADD2) | `IFC4X3_ADD2` | buildingSMART's official documentation; the version approved by ISO. The ISO edition in force is ISO 16739-1:2024 |
| IFC4 ADD2 TC1 (4.0.2.1) | `IFC4` | "Official release" in buildingSMART's documentation |
| IFC2x3 TC1 | `IFC2X3` | an older IFC version; the inspector reads it |

Our tool writes IFC4; the inspector reads all three.

## The inspector

| Place | What it shows |
|---|---|
| **Structure** | the tree built from aggregation and containment; what the tree does not reach, apart |
| **Counts** | every kind of entity with a GlobalId, with its count |
| **File** | the header (FILE_DESCRIPTION, FILE_NAME, FILE_SCHEMA), units, number of records |
| 3D | the Body shapes it can read: extruded solids (rectangle, circle, free profile), triangulated and polygonal face sets, faceted solids, mapped items. Cuts and openings are not made, and it says so |
| right column | GlobalId, type, material, property and quantity sets, container, openings, attributes, how it is drawn in 3D |

Short quotes and names from the IFC documentation: © buildingSMART International Ltd., CC BY-ND 4.0. "IFC", "openBIM"
and "buildingSMART" are trademarks of buildingSMART; they are used here only to say what we describe.
