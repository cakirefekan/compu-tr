---
lesson: 16-openbim-ifc
kind: tutorial
lang: en
title: "A look inside your own IFC, then inside one from another source"
objectives: [K19.a, K19.b, K19.c]
terms: [ifc, spatial-structure, type, material, property-set, quantity-set]
minutes: 45
tool: bim.compu.tr
---

# A look inside your own IFC, then inside one from another source

In this lesson you export a small model as IFC and read it in the tool's **IFC inspector**: the file's schema, the tree
from the project down to the elements, how many of each entity there are, and a wall's GlobalId, type, material and
property sets. Then you change the model, export it again and see that the same wall keeps its GlobalId. Last, you open
an openly licensed sample file published by buildingSMART (IFC 4.3) and compare it with your own.

The inspector is read-only: a file you open adds nothing to the project and writes no undo step. The file does not
leave your computer.

You need: a browser tab with bim.compu.tr; an internet connection for step 6. Time: about 45 minutes.

## 1. A small model

1. **File menu** › **New project**.
2. In the **Level 0** plan, **Wall ▸ Rectangle**: click (0, 0), then (800, 500).
3. **Door**: click the bottom wall at x ≈ 300. **Window**: click the middle of the right wall.
4. **Room**: click inside the four walls. Esc.

## 2. Export the IFC and open it in the inspector

1. **File menu** › **Download IFC**. The browser downloads an `.ifc` file.
2. **File menu** › **Open an IFC file to inspect…**. The inspector opens and a file chooser appears; pick the file you
   downloaded. (Typing `Inspect IFC` in the command search, Ctrl K, leads to the same place. You can also drag the file
   onto the inspector and drop it.)
3. The inspector's top line gives the file's name and schema: `IFC4`. Our tool writes IFC4 today.

## 3. The file's header and its tree

1. In the left column, switch to the **File** tab. **Schema (FILE_SCHEMA)** is `IFC4`; **Units** are metre, square
   metre, cubic metre. They are read from the header at the start of the file and from the project's unit assignment.
2. Back to the **Structure** tab. The tree goes down like this: `IfcProject` (your project's name) › `IfcSite` (Site) ›
   `IfcBuilding` (Building) › `IfcBuildingStorey` (Level 0 and Level 1). Under Level 0 are four `IfcWall`, one
   `IfcDoor`, one `IfcWindow` and one `IfcSpace` (your room).
3. Switch to the **Counts** tab. Every kind of entity with a GlobalId is listed with its count: 4 `IfcWall`, 1
   `IfcDoor`, 1 `IfcWindow`, 2 `IfcOpeningElement`. Relationships (`IfcRelAggregates`,
   `IfcRelContainedInSpatialStructure`) are entities too and are counted. Click a row to list only that kind; **Back to
   the tree** brings the tree back.

## 4. One wall's data

1. In the **Structure** tab, click one of the four walls. It turns green in 3D; the right column shows its data.
2. The 22-character code under the heading is the wall's GlobalId. Write down its first six characters.
3. **Type**: the wall's type object (`IfcWallType`), with the tool's "Family: Type" name. **Material**: its layers and
   thicknesses. **Contained in**: Level 0. **Its openings**: the opening the door or the window cuts (for the bottom or
   the right wall).
4. **Property sets**: `Pset_WallCommon` and the tool's own parameters (`compu_Parameters`). When a set says "from the
   type", it belongs to the type, and every wall of that type shares it. Here `Pset_WallCommon` comes from the type;
   `compu_Parameters` is on the wall itself and on the type.
5. **Quantities**: the wall says "No quantity sets."; our tool writes no quantity set for walls. Click the room in the
   tree: its `Qto_SpaceBaseQuantities` set holds its area, perimeter, volume and height.
6. Open the **Attributes** row: the wall's values in the file, in order (1 GlobalId, 3 Name, 6 ObjectPlacement…). A
   position whose name we do not know shows its number only.
7. Click the window in 3D: the right column moves to the window, and the tree marks it. The **In 3D** row of the bottom
   and the right wall says "partly drawn · Drawn without its openings cut out": the inspector does not cut openings
   out of a wall, and says so.

## 5. A GlobalId stays from one export to the next

1. Close the inspector (×). Put another **Door** in the top wall at x ≈ 500.
2. **File menu** › **Download IFC** for the new file; open it with **Open an IFC file to inspect…**.
3. Find the wall you picked in step 4: the first six characters of its GlobalId are the same. **Counts** now shows 2
   `IfcDoor`; the new door has a GlobalId of its own.
4. The right column says "This GlobalId is in the open project too.". **Select in the project**: the inspector closes
   and that wall is selected in the plan. The project did not change: no new undo step was written.

## 6. A file from another source

1. In the browser, open the github.com/buildingSMART/Sample-Test-Files repository; from the folder
   `IFC 4.3.2.0 (IFC 4.3 ADD2)` › `Simple-Scene`, download `Building-Architecture.ifc`. It is a sample file of
   buildingSMART; the repository's licence is CC BY 4.0 (credit: © buildingSMART International Ltd.).
2. **Open an IFC file to inspect…** › pick the file. The top line says `IFC 4.3 (IFC4X3_ADD2)`.
3. Compare it with your own file:
   - In the **File** tab, **Units** are millimetres (yours are metres). The same wall length is written with different
     numbers in the two files; the reader takes the unit from the file.
   - **Counts** has kinds your file does not: `IfcSpatialZone`, `IfcEarthworksFill`. The second is an entity of the IFC 4.3
     documentation; in the IFC4 file of the same scene the same sand bedding (with the same GlobalId) is written as an
     `IfcBuildingElementProxy`.
   - In the tree, there is an `IfcSite` inside an `IfcSite`: the writer split the site in two. The tree follows rules;
     how deep it goes is the writer's choice.
   - Click a wall: in this file the wall's **Quantities** hold `Qto_WallBaseQuantities` (length, width, area, volume).
     Which sets are written depends on the program that writes the file and on its export settings.
4. The bottom line says "14 drawn · 0 partly · 0 not drawn", and "Every shape is drawn" shows at the top right of the
   3D view. The small box beside the model is the file's own origin marker (`IfcBuildingElementProxy`); the second
   marker, far off, is for the geographic position.

## 7. Check yourself

- [ ] I can say my file's schema and unit, and the sample's (IFC4, metres; IFC 4.3, millimetres).
- [ ] I can name the steps of the tree: project, site, building, storey, space and elements.
- [ ] I found a wall's GlobalId, type, material and property sets, and told the set that comes from the type apart.
- [ ] I changed the model and exported it again; the same wall kept its GlobalId, the new door got its own.
- [ ] I know where to read what the inspector could not draw (the bottom line, **Not fully drawn**, the **In 3D** row).
