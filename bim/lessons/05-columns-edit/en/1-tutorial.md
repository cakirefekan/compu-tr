---
lesson: 05-columns-edit
kind: tutorial
lang: en
title: "Columns on a grid: load, place, copy, rotate, move"
objectives: [K12.a, K12.b, K05.c, K08.a]
terms: [column, loadable-family, library, grid, move, copy, rotate, type-editor, room-bounding]
minutes: 45
tool: bim.compu.tr
---

# Columns on a grid: load, place, copy, rotate, move

In this lesson you set up a small structural grid, 10 × 6 metres, load a column family from the library, make your
own column type and stand six columns on the grid crossings. You place only one column by hand: the other five are
copies. Then you turn one column by 45° and try moving one.

Keep to the same sizes throughout: at the end you export the model, and the lesson file check compares the file with
these sizes.

You need: a browser tab with bim.compu.tr. Time: about 45 minutes.

## 1. A new project and the grid

1. **File menu** › **New project**; then **File menu** › **Project information…**: **Project name** `L05 Columns`, **Length unit** **cm**, **OK**. The project
   has **Level 0** (±0) and **Level 1** (+300 cm).
2. Click **Level 0** under **Floor plans**, choose **Grid** and draw three vertical grids, each from y = −100 to
   y = 700: at x = 0, x = 500 and x = 1000. The tool names them **1**, **2**, **3**.
3. Draw a horizontal grid from (−100, 0) to (1100, 0). The tool calls it **4**: select it and set its **Name** to `A`.
4. Draw the last one from (−100, 600) to (1100, 600). It is called **B** by itself.

That is lesson 01's way of drawing grids; if a step is unclear, its how-to has the recipe.

## 2. Load a column family

Doors and windows came with the new project. Columns did not: they are a **loadable** family, kept in the tool's
library until a project needs them.

1. In the Project panel, look under **Families and types** › **Load from library…**: the line **Column: Rectangular column** has a **+** at its end.
   Click it.
2. The line leaves the library list. Under **Families and types** a new category, **Column**, appears with the family
   **Rectangular column** and two types: **40 × 40 cm** and **30 × 30 cm**.

Now compare the two kinds. Select a grid line: the header of the properties panel says **System family**. A grid, a
wall, a floor, a level are system families: every project has them, you never load them. The column family says
**Loadable family**.

## 3. Your own column type

1. Under **Column**, press **…** next to **40 × 40 cm**: the **Type editor** opens.
2. **Duplicate**, type `L05-COL` as **The new type's name**, **OK**. On **The type's values**, **Width** and **Depth**
   are 40 cm and **Material** is **Concrete**. Leave them; **Apply**.

The type's name is a code so that it does not depend on the language; the file check looks for this name.

## 4. The first column

1. Choose **Column** in **All** (at the bottom of the left rail) and **Rectangular column: L05-COL** in the **Type** selector of the tool options under the drawing.
2. Move the pointer over the crossing of grids **A** and **1**: the point snaps to the crossing. Click. One column
   stands there.
3. Select it and read its **This element's values**: **Bottom level** is **Level 0** (the plan you placed it in),
   **Upper level** is **Level 1**, both offsets 0, so the column is 300 cm high. **Bounds rooms** is ticked: a column
   is room-bounding unless you clear it. **Rotation** is 0°.

## 5. Copy: five columns from one

1. With the column at A/1 selected, choose **Copy** in the selection bar under the drawing. Click the A/1 crossing as the start point.
2. Move the pointer to the right (along grid A) and type `500`, then Enter. A copy stands at A/2, and the copy is now
   the selection.
3. Click the A/2 crossing, move to the right, type `500`, Enter: a third column at A/3. (Each copy carries on from
   the last one, so you can keep going.)
4. Choose **Select**. Click the column at A/1, then the ones at A/2 and A/3 with Shift held: three are selected.
5. **Copy** again: click the A/1 crossing, then the B/1 crossing. Three new columns stand on grid B.

Count them in the Project panel: **L05-COL** shows **6**. Every copy has the same type and the same instance values
as its original; only its position differs.

## 6. Rotate one column

1. Select the column at B/3 (Esc first, then **Select**, if a tool is still active).
2. Choose **Rotate**. Click the B/3 crossing: that is the centre of rotation.
3. Move the pointer up and to the right of the centre. The angle is measured from the east, in 5° steps; when the
   line points exactly north-east, click. The column turns by 45° about its own centre.
4. Its **Rotation** now reads 45°. The other five still read 0°.

## 7. Move, and take it back

1. Select the column at A/2 and choose **Move**. Click the A/2 crossing as the start point.
2. Move the pointer to the right, type `100`, Enter. The column now stands 1 m off the grid: its **Shape** group shows
   **Location** x = 600.
3. That is not what the grid wants: **Undo** (Ctrl+Z). The column is back at A/2, x = 500.

Move, copy and rotate never change a type or an instance value other than the position (and, for rotate, the
**Rotation**). That is why they are safe to use on many elements at once.

## 8. Save and export IFC4

1. **File menu** › **Save to file**: the project downloads as a `.json` file.
2. **File menu** › **Download IFC**: the six columns are written as IFC columns with their type, and the grid lines with their names.
3. Drop the file on the lesson file check page (`app/check/?lesson=05`). It reads the six columns of L05-COL, the
   5 m and 6 m between them, their section and height and the one turned by 45°, and lists what does not match yet.
   If you kept the column moved in step 7, the check says so. The file does not leave your computer.

## What you learned

- A loadable family comes from the library into the project; a system family is always there.
- Columns stand on grid crossings because the crossings snap; their height comes from two levels.
- Copy keeps the type and the values and changes only the place; a typed distance makes the copy exact.
- Rotate turns about a centre you choose; move with a typed distance, and Undo when it was wrong.

Next: recipes (2-how-to.md), the parameters (3-reference.md) and why (4-explanation.md).
