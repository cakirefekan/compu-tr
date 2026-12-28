---
lesson: 07-rooms-materials
kind: mirror-task
lang: en
title: "Mirror task: two rooms, a separation line and materials in BimApp, then IFC4"
objectives: [2.4.d, 1.7.d, 1.7.c, 2.4.b]
minutes: 45
tool: BimApp
checker: bim/public/app/check/checks-b.js (MIRROR_07; expect.json)
---

# Mirror task: two rooms, a separation line and materials in BimApp, then IFC4

Build the box, the two rooms and the materials of the tutorial (1-tutorial.md) in real BimApp, and export IFC4.

Each step says what to do and how BimApp behaves, with Vendor help page (BimApp 2026 help, opened on 28 December
2026; sources.md). This lesson is independent of Vendor; BimApp is a trademark of Vendor. Without BimApp, skip this
task; the questions are answered without the software.

## The target model

| | |
|---|---|
| Levels | two storeys: ±0.00 and +3.00 m |
| Materials | two new project materials, `L07-GYPSUM` and `L07-WOOD` (each a duplicate of a similar material) |
| Wall type | `L07-WALL`, exterior to interior: 2 cm plaster (Finish 1), 19 cm brick (Structure, core), 2 cm `L07-GYPSUM` (Finish 1): 23 cm |
| Walls | 4 walls of this type round a 10 × 6 m rectangle, on their centre lines, clockwise, ±0.00 to +3.00 |
| Separation | one room separation line across the box, 6 m from the centre of the left wall |
| Rooms | number 1 `Living` (left, about 33.96 m²) and number 2 `Kitchen` (right, about 22.42 m²) |
| Door | type `L07-DOOR` (a duplicate of a single door type) whose material is `L07-WOOD`, in the upper wall, in the living room |

## Steps

1. **Project and levels.** A metric template; two storeys at ±0.00 and +3.00.

2. **Two materials.** Manage tab › *Materials* opens the *Material Browser*. Duplicate a gypsum board material (or
   any similar one) and name the copy `L07-GYPSUM`; duplicate a wood material and name it `L07-WOOD`. Vendor
   recommends making a new material by duplicating a similar one.
   Materials: https://example.invalid/removed-link
   Create a Material: https://example.invalid/removed-link

3. **The wall type.** Select a basic wall type, *Edit Type*, *Duplicate*, `L07-WALL`. *Structure* › *Edit*: three
   layers as in the table; in the interior finish row's *Material* column pick `L07-GYPSUM`. That is a wall's
   material as a "physical parameter".
   Apply Materials to Elements: https://example.invalid/removed-link
   Apply a Material by Element Parameter: https://example.invalid/removed-link

4. **The walls.** Draw the four walls on their centre lines, clockwise, from ±0.00 to +3.00, round a 10 × 6 m
   rectangle (as in lesson 01's mirror task, step 5), so that the gypsum layer is inside.

5. **The first room, then the line.** Room tool: click in the left part; *Number* `1`, *Name* `Living`. Then
   Architecture tab › Room & Area › Room drop-down › *Room Separation Line*; sketch one line across the box, 6 m from
   the centre line of the left wall. The room's boundary adjusts to the line.
   Add a Room Separation Line: https://example.invalid/removed-link
   About Room Separation Lines: https://example.invalid/removed-link
   About Room-Bounding Elements: https://example.invalid/removed-link

6. **The second room.** Room tool: click in the right part; *Number* `2`, *Name* `Kitchen`. Compare the areas with
   the target (BimApp default area boundary is the wall finish, as in lesson 01).

7. **The door and its material.** Make a door type `L07-DOOR` (*Edit Type*, *Duplicate*). Find its material parameter
   under *Materials and Finishes*: in the Properties palette if it is an instance parameter, in *Type Properties* if
   it is a type parameter (it depends on the family). Pick `L07-WOOD`. Place the door in the upper wall, in the living
   room.
   Apply a Material by Family: https://example.invalid/removed-link

8. **Export IFC4.** *File › Export › IFC*, `L07-<your name>.ifc`, **IFC4 Design Transfer View**, *Export IFC common
   property sets* and *Export base quantities* on, plain *IFC*.
   Export a Model to IFC: https://example.invalid/removed-link
   IFC Export Setup Options: https://example.invalid/removed-link

9. **Room bounding (after the export; not checked).** Select the right-hand wall. In the Properties palette, clear
   *Room Bounding*: "If selected, the wall is part of a room boundary", so now it is not, and the Kitchen loses that
   side of its boundary. Look at the Kitchen's boundary and area (how BimApp reports a room that is no longer enclosed
   was not confirmed on a page). Select *Room Bounding* again (or undo) and see the area come back.
   Wall Instance Properties: https://example.invalid/removed-link
   About Room-Bounding Elements: https://example.invalid/removed-link

10. **Check it.** Open the tool's check page (`app/check/?lesson=07` on bim.compu.tr), check that lesson 07 is
   chosen, and choose or drop your file; or, in the repository, `node bim/lessons/07-rooms-materials/check.mjs L07-yourname.ifc en`.
   The file does not leave your computer. Warnings (!) do not stop you passing.

## What the checker looks at

| Check | To pass | Most likely reason if not |
|---|---|---|
| Schema | IFC4 | another IFC version |
| Wall type | 4 walls of a type containing `L07-WALL` | the type not duplicated or named; a wall drawn twice |
| Layers | 2 + 19 + 2 cm (either order) | a layer missing or thicker |
| Layer material | exactly one finish layer's material name contains `L07-GYPSUM` (or gypsum) | the material changed on the wrong layer, or on both |
| Rooms | 2 spaces | the separation line missing or not reaching the walls (one big room) |
| Room 1, Room 2 | NetFloorArea 33.66–34.61 m² and 22.12–22.99 m² (finish to core faces, with a margin) | the line not at 6 m; base quantities off |
| Room names (warning) | Living (or Salon), Kitchen (or Mutfak) | names not set |
| Door | a door of a type containing `L07-DOOR` | the type not duplicated or named |
| Door material (warning) | a material containing wood, timber or `L07-WOOD` on the door or its type | the material parameter not set; the export did not write door materials |

How BimApp writes a door's materials to IFC was not confirmed on a page (sources.md D), so that check is a warning.
