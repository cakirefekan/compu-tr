---
lesson: 05-columns-edit
kind: tutorial
lang: en
title: "Columns on a grid: load, place, copy, rotate, move"
objectives: [2.4.a, 2.4.b, 1.5.c, 1.8.a]
minutes: 45
tool: bim.compu.tr
---

# Columns on a grid: load, place, copy, rotate, move

In this lesson you set up a small structural grid, 10 × 6 metres, load a column family from the library, make your
own column type and stand six columns on the grid crossings. You place only one column by hand: the other five are
copies. Then you turn one column by 45° and try moving one.

Keep to the same sizes throughout: the mirror task (5-mirror-task.md) has you build the same grid in BimApp and checks
the file against these sizes.

You need: a browser tab with bim.compu.tr. Time: about 45 minutes.

## 1. A new project and the grid

1. **New**. With nothing selected, set **Project name** to `L05 Columns` and **Length unit** to **cm**. The project
   has **Level 0** (±0) and **Level 1** (+300 cm).
2. Click **Level 0** under **Level plans**, choose **Grid** and draw three vertical grids, each from y = −100 to
   y = 700: at x = 0, x = 500 and x = 1000. The tool names them **1**, **2**, **3**.
3. Draw a horizontal grid from (−100, 0) to (1100, 0). The tool calls it **4**: select it and set its **Name** to `A`.
4. Draw the last one from (−100, 600) to (1100, 600). It is called **B** by itself.

That is lesson 01's way of drawing grids; if a step is unclear, its how-to has the recipe.

## 2. Load a column family

Doors and windows came with the new project. Columns did not: they are a **loadable** family, kept in the tool's
library until a project needs them.

1. In the project tree, look under **Library (load)**: the line **Column: Rectangular column** has a **+** at its end.
   Click it.
2. The line leaves the library list. Under **Families and types** a new category, **Column**, appears with the family
   **Rectangular column** and two types: **40 × 40 cm** and **30 × 30 cm**.

Now compare the two kinds. Select a grid line: the header of the properties panel says **System family**. A grid, a
wall, a floor, a level are system families: every project has them, you never load them. The column family says
**Loadable family**.

> **In BimApp this is called…** *Load Family* (Insert tab). In BimApp, families are loaded from RFA files in a library;
> afterwards "The family type is now available to place in the project." System families (walls, roofs, floors, and
> also levels and grids) are predefined: "You do not load them into your projects from external files". BimApp has a
> third kind, the in-place family, made for one unique, project-specific element; this tool has no in-place families
> (4-explanation.md).
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 3. Your own column type

1. Under **Column**, press **…** next to **40 × 40 cm**: the **Type editor** opens.
2. **Duplicate**, type `L05-COL` as **The new type's name**, **OK**. On **Type parameters**, **Width** and **Depth**
   are 40 cm and **Material** is **Concrete**. Leave them; **Apply**.

The type's name is a code so that it does not depend on the language; the mirror task asks for the same name.

## 4. The first column

1. Choose **Column** in the tool strip and **Rectangular column: L05-COL** in the **Type** selector above the plan.
2. Move the pointer over the crossing of grids **A** and **1**: the point snaps to the crossing. Click. One column
   stands there.
3. Select it and read its **Instance parameters**: **Bottom level** is **Level 0** (the plan you placed it in),
   **Upper level** is **Level 1**, both offsets 0, so the column is 300 cm high. **Bounds rooms** is ticked: a column
   is room-bounding unless you clear it. **Rotation** is 0°.

> **In BimApp this is called…** an *architectural column* (Architecture tab › Column › *Column: Architectural*). You
> click in a plan to place it; its height comes from *Base Level* and *Top Level* plus offsets; the Options Bar has
> *Room Bounding* and *Rotate after placement*. Columns are usually aligned "by selecting a grid line or wall".
> BimApp column also has *Moves With Grids*: "Columns move when grid lines are moved." The tool's column has the
> same parameter, **Moves with grids**, on by default.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 5. Copy: five columns from one

1. With the column at A/1 selected, choose **Copy**. Click the A/1 crossing as the start point.
2. Move the pointer to the right (along grid A) and type `500`, then Enter. A copy stands at A/2, and the copy is now
   the selection.
3. Click the A/2 crossing, move to the right, type `500`, Enter: a third column at A/3. (Each copy carries on from
   the last one, so you can keep going.)
4. Choose **Select**. Click the column at A/1, then the ones at A/2 and A/3 with Shift held: three are selected.
5. **Copy** again: click the A/1 crossing, then the B/1 crossing. Three new columns stand on grid B.

Count them in the project tree: **L05-COL** shows **6**. Every copy has the same type and the same instance values
as its original; only its position differs.

> **In BimApp this is called…** the *Copy* tool (Modify tab). Select, *Copy*, click a start point, then "Click to
> place the copy or enter a value for the listening dimension." For several copies in a row you select *Multiple* on
> the contextual tab; Esc ends the tool.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 6. Rotate one column

1. Select the column at B/3 (Esc first, then **Select**, if a tool is still active).
2. Choose **Rotate**. Click the B/3 crossing: that is the centre of rotation.
3. Move the pointer up and to the right of the centre. The angle is measured from the east, in 5° steps; when the
   line points exactly north-east, click. The column turns by 45° about its own centre.
4. Its **Rotation** now reads 45°. The other five still read 0°.

> **In BimApp this is called…** the *Rotate* tool. A centre of rotation is shown at the selection's centre (you can
> place another one); you click a start ray and then an end ray, or type the angle, or use the *Angle* option. This
> tool measures from the east instead of from a start ray, and you cannot type the angle yet (see the README).
> https://example.invalid/removed-link

## 7. Move, and take it back

1. Select the column at A/2 and choose **Move**. Click the A/2 crossing as the start point.
2. Move the pointer to the right, type `100`, Enter. The column now stands 1 m off the grid: its **Shape** block shows
   **Location** x = 600.
3. That is not what the grid wants: **Undo** (Ctrl+Z). The column is back at A/2, x = 500.

Move, copy and rotate never change a type or an instance value other than the position (and, for rotate, the
**Rotation**). That is why they are safe to use on many elements at once.

> **In BimApp this is called…** the *Move* tool (Modify tab): select, *Move*, click a start point, then click again,
> or "type a value for the distance to move the element, and press Enter." Its *Constrain* option keeps the movement
> perpendicular or collinear to the element; *Disjoin* breaks the element's joins first.
> https://example.invalid/removed-link

## 8. Save and export IFC4

1. **Save**: the project downloads as a `.json` file.
2. **Download IFC**: the six columns are written as IFC columns with their type, and the grid lines with their names.

## What you learned

- A loadable family comes from the library into the project; a system family is always there.
- Columns stand on grid crossings because the crossings snap; their height comes from two levels.
- Copy keeps the type and the values and changes only the place; a typed distance makes the copy exact.
- Rotate turns about a centre you choose; move with a typed distance, and Undo when it was wrong.

Next: recipes (2-how-to.md), the parameters (3-reference.md), why (4-explanation.md), and the mirror task in BimApp
(5-mirror-task.md).
