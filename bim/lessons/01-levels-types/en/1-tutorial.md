---
lesson: 01-levels-types
kind: tutorial
lang: en
title: "Levels, grids and types: a small two-level house shell"
objectives: [2.1.a, 2.1.b, 1.5.a, 1.5.b, 1.1.a, 1.1.b, 2.4.c, 1.3.a, 1.3.d, 1.2.a, 1.2.b, 1.7.a, 1.7.b, 1.7.c]
minutes: 60
tool: bim.compu.tr
---

# Levels, grids and types: a small two-level house shell

In this lesson you build a small one-room house shell, 8 × 6 metres, in bim.compu.tr: two levels, four grids, a
layered exterior wall type, four walls, a floor, a door, a window and a room. Then you change **a type** and see all
four walls change, and change **an instance** and see only one wall change. At the end you write a formula.

Keep to the same sizes throughout: the mirror task (5-mirror-task.md) has you build the same model in another BIM
program and checks the file against these sizes.

You need: a browser tab with bim.compu.tr. Time: about an hour.

## 1. A new project and its units

1. In the top bar, **New** opens a new project. With nothing selected, the properties panel on the right shows the
   project: set **Project name** to `L01 House`.
2. Set **Length unit** to **cm**. The unit changes only how values are shown and typed; the tool stores sizes the
   same way inside.

A new project comes with two levels: **Level 0** (±0) and **Level 1** (+300 cm).

> **In BimApp this is called…** *Project Units* (Manage tab). In BimApp too, the setting changes how units are displayed.
> https://example.invalid/removed-link

## 2. Levels: one more, without a plan

1. Open **Levels and grids** in the top bar (or **Manage** next to **Level plans** in the project tree on the left).
2. Read the **Elevation** of **Level 0** and **Level 1**: 0 and 300.
3. **Add a level**. A new row appears; in it set **Name** to `Parapet` and **Elevation** to `360`, and **clear** the
   **Building storey** and **Has a plan** boxes. This is a reference level: elements can be constrained to it, but it
   has no plan of its own and is not written to IFC as a storey. **Close**.
4. Check that **Parapet** is not in the project tree's **Level plans** list.

> **In BimApp this is called…** a *Level*. In BimApp, levels are drawn in a section or elevation view; a new level gets
> a plan by default (*Make Plan View*), and a level made with that box cleared counts as a non-story or reference
> level. Its height is the level's *Elevation* property; the *Building Story* flag marks a functional storey.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 3. Grids

1. Click **Level 0** under **Level plans** to show its plan. Choose **Grid** in the tool strip. (The status bar at
   the bottom shows where the pointer is; clicks snap to 5 cm.)
2. Draw a vertical grid from (0, −100) to (0, 700). The tool names it **1**.
3. Draw the second vertical grid from (800, −100) to (800, 700): the tool calls it **2** by itself.
4. Draw a horizontal grid from (−100, 0) to (900, 0). The tool calls it **3**. Select it and set its **Name** to `A`
   in the properties on the right.
5. Draw the last grid from (−100, 600) to (900, 600): this time the tool calls it **B**, because the next name
   continues the last one given (1 → 2, A → B).

Grids show on every plan.

> **In BimApp this is called…** a *Grid*. BimApp also numbers grids automatically; to change the number you click the
> number in the bubble.
> https://example.invalid/removed-link

## 4. A wall type: duplicate, then layers

Prepare the type before drawing walls. A type is a named variation of a family; all walls of one type share the
type's values.

1. In the project tree, under **Families and types**, open **Wall**: the family **Basic wall** has the type **Brick
   19 + plaster 2+2**. Press the **…** button next to it: the **Type editor** opens.
2. **Duplicate**, type `L01-EXT` as **The new type's name**, **OK**. (It is a code so that the name does not depend
   on the language; the mirror task asks for the same name.)
3. On the **Layers** tab make the layer table, from the exterior to the interior (change the first plaster layer,
   **Add a layer** for the insulation and move it with **Up** and **Down**):

   | # | Function | Material | Thickness | Core |
   |---|---|---|---|---|
   | 1 | Finish 2 | Plaster | 3 cm | |
   | 2 | Thermal / air | Insulation | 5 cm | |
   | 3 | Structure | Brick | 19 cm | ✓ |
   | 4 | Finish 1 | Plaster | 2 cm | |

4. Below the table, **Total thickness** reads 29 cm; on the **Type parameters** tab, **Width** is 29 cm and cannot
   be typed: it is the sum of the layers.
5. **Apply**.

Break something on purpose: set the insulation to `0.2`. The editor refuses to save: a layer other than a membrane
must be at least 0.4 cm. Also try taking the structure layer out of the core: the core cannot be empty. Then undo.

> **In BimApp this is called…** Duplicating a type: select the element, *Edit Type*, *Duplicate* in the *Type
> Properties* dialog, a name. Layers are in the wall type's *Structure* property (*Edit* opens the *Edit Assembly*
> dialog), where layers are inserted, moved up and down and given a function, a material and a thickness. The core is
> the layers between the two *Core Boundary* rows. BimApp rules: a layer in the core must be thicker than zero, a
> membrane layer takes no thickness, other layers cannot be thinner than 4 mm. After *Duplicate*, "the new type is
> assigned to the selected element" in BimApp; this tool does the same: when elements of the family are selected,
> **Give the new type to the selected elements** comes ticked, and you can clear it to keep their type.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 5. Walls

1. In the **Level 0** plan, choose **Wall** in the tool strip, the **Line** mode, and **Basic wall: L01-EXT** in the
   **Type** selector above the plan. A new wall gets the plan's level as its **Base level** and the level above
   (Level 1) as its **Top level**; its **Location line** is *Wall centre*.
2. Click the grid crossings **clockwise** as you see them in the plan: A/1 → B/1 → B/2 → A/2 → A/1. Each click starts
   the next wall from the last point; clicking the first point again closes the chain. That makes four walls; the
   corners join. Why clockwise: the tool puts a wall's exterior side on the left of the direction you draw it, so
   walls drawn clockwise have their exterior layers (the 3 cm plaster and the insulation) outside.
3. Select a wall. The properties panel shows two separate blocks: **Type parameters** (not changed here; it says
   "Elements of this type: 4") and **Instance parameters** (this wall only). **Free height** is 300 cm and cannot be
   typed, because the top level is set: the height follows from Level 1's elevation.

Try the location line: select a wall and set **Location line** to *Outer finish face*. The drawn line stays where it
is and the wall shifts around it. Then set it back to *Wall centre*.

> **In BimApp this is called…** The wall instance properties *Base Constraint*, *Base Offset*, *Top Constraint*, *Top
> Offset*, *Unconnected Height*; *Top Offset* is enabled only when the top constraint is a level. *Location Line* has
> six options, *Wall Centerline* by default; when a wall is flipped, the location line is the axis. While drawing, the
> *Options Bar* has *Height*, *Location Line* and *Chain*. BimApp puts the exterior side the same way: "When you draw
> a wall from left to right, its exterior face (Finish Face: Exterior) is at the top by default."
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 6. Floor

1. In the **Level 0** plan choose **Floor**, the **From walls** mode, and the type **Floor: RC 15 + screed**.
2. Click one of the four walls: the tool follows the closed ring of walls from it and makes the floor at once. (If
   the walls do not close a ring, it says "The sketch is not a closed loop"; walls can also be picked one by one and
   ended with **Finish**.)

> **In BimApp this is called…** a *Floor*. In BimApp, *Pick Walls* is active by default when sketching the boundary; the
> boundary must be a closed loop; *Finish Edit Mode* ends it. The floor's top face is given by *Level* and *Height
> Offset from Level*.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 7. Door and window

1. Choose **Door**, type **Single door: 90 × 210 cm**. Move over the wall on grid A: the door's outline shows in the
   wall. Click near the middle: the door cuts an opening in the wall. Change the swing with **Flip facing** and **Flip
   hand**.
2. For the window, the type first: in the project tree, under **Window**, press **…** next to the type **120 × 150
   cm** of the family **Fixed window**. **Duplicate**, name `120 × 120`, **OK**; on **Type parameters** set
   **Height** to 120 cm; **Apply**.
3. Choose **Window**, type **Fixed window: 120 × 120**, and place it in the wall on grid 2. In its instance
   parameters set **Sill height** to 90 cm. **Head height** cannot be typed: 90 + 120 = 210 cm, the same as the top of
   the door.
4. Try moving the wall: select it, **Move**, click a start point and a target point. The window goes with it. Then
   **Undo** (Ctrl+Z).

> **In BimApp this is called…** a *Door*, a *Window*. In BimApp too, placing a door in a wall cuts an opening in the
> wall automatically. While placing a door in a plan view, the Spacebar flips the hinge side. A window's *Sill Height*
> and *Head Height* are relative to the level it is placed on, and are instance properties.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 8. Room

1. Choose **Room** and click inside the walls. The room finds its boundary from the room-bounding elements around it
   (here the four walls).
2. Set **Name** to `Living`; **Number** is already `1`.
3. Read the **Area**: about **44.02 m²**. The walls sit on the grids with their centre lines, so their inner finish
   faces are (800 − 29) × (600 − 29) cm apart. The area cannot be typed.
4. Select a wall and clear **Bounds rooms**: the room's warning says "The room is not enclosed". Turn it back on.

> **In BimApp this is called…** a *Room*. In BimApp a room is placed with the *Room* tool by clicking in a plan; the
> *Options Bar* has *Upper Limit* and *Offset*. A room's *Area* is computed from the room-bounding elements and is
> read-only. When a wall's *Room Bounding* is selected, the wall is part of a room boundary. BimApp too measures the
> area from the wall finish by default: "By default, BimApp computes the room area using the wall finish as the
> boundary." (Its *Area and Volume Computations* setting can move the boundary to the wall centre or the core.)
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 9. Change a type parameter: four walls at once

1. Select a wall, **Edit type** (at the bottom of its **Type parameters** block).
2. On **Layers**, raise the insulation layer **from 5 cm to 8 cm**. At the bottom of the editor it says **Elements
   that will change: 4**.
3. **Apply**. All four walls get thicker at once (Width 32 cm); the door and window stay where they are.
4. Look at the room's area: it is now **43.62 m²** by itself, because the walls' inner faces moved in
   ((800 − 32) × (600 − 32) cm).

A type's value changes **every** instance of that type. That is the most important sentence of this lesson.

> **In BimApp this is called…** *Type Properties*. In BimApp too, type properties apply to all instances of the type; a
> change to instance properties affects only that instance. The *Edit Type* button opens the type's properties.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 10. Change an instance: one wall only

1. Select the wall on grid B.
2. In **Instance parameters** set **Top level** to **Parapet**. Only this wall rises to 360 cm; the other three
   stay at 300 cm. The type did not change: all four walls are still **L01-EXT**.
3. Now set **Parapet**'s **Elevation** to 380 in **Levels and grids**: that wall rises with it. Set it back to 360.

Two ideas here: the height is an **instance** value (each wall has its own constraints), and an element constrained
to a level changes when the level changes.

## 11. A formula

Formulas live in a family's parameters. Add a parameter to the window family that computes the window's opening area.

1. In the project tree, under **Window**, press **…** next to a type of **Fixed window**; in the **Type editor** open
   the **Family parameters and formulas** tab.
2. Under **A new family parameter**: **Parameter** `Opening Area`, **Kind** **Area**, **Type / instance** **Type**.
3. First write a wrong **Formula** on purpose: `Width + Height`, and press **Add**. The editor refuses it with "The
   result does not fit this parameter's kind": the sum of two lengths is a length and cannot go into an area.
4. Try this too: `Width * Height + 10`. Not this either ("The units do not fit"): a number without a unit cannot be
   added to an area. This tool never **guesses** the unit of a bare number; write units on constants (like `10 cm`).
   Here no constant is needed at all.
5. The right one: `Width * Height`, **Add**, then **Apply**.
6. In the window's **Type parameters**, **Opening Area** shows **1.44 m²** with an ƒ mark. Look at the **120 × 150
   cm** type: 1.80 m². The formula is in the family, so it works for every type of the family.

Formulas use a decimal point (`1.5 m`), because the comma separates a function's arguments.

> **In BimApp this is called…** the *Family Types* dialog (in the family editor): *Add* adds a family parameter, and
> you choose whether it is *Instance* or *Type*; the formula is typed in the *Formula* column. In BimApp, parameter
> names in formulas are case sensitive. For addition both sides must have the same unit type; a product's unit is the
> product of the inputs' units. BimApp guesses the unit of a bare number so that the formula agrees, and Vendor
> advises writing a unit on every constant; this tool does not guess, it rejects the bare number.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 12. Save and export IFC4

1. **Save**: the project downloads as a `.json` file.
2. **Download IFC**: the model downloads as IFC4. The storeys (Level 0, Level 1), the wall type with its layers, the four
   walls, the door and window with their openings and the room's area are in the file.

## What you learned

- Levels carry elevations; elements are constrained to levels and change when the levels change. A reference level
  without a plan can be a constraint too.
- Grids take their names in sequence; a name can be changed.
- An element sits in a chain **category › family › type › instance**. A type's value changes every instance, an
  instance's value only that one.
- A layered type's width comes from its layers; layers follow rules.
- Doors and windows are hosted by a wall and cut an opening in it; a room finds its boundary from the elements
  around it.
- Formulas live in a family's parameters and their units are checked.

Next: a short recipe (2-how-to.md), the reference (3-reference.md), why it works this way (4-explanation.md), and the
mirror task in which you build the same model in BimApp (5-mirror-task.md).
