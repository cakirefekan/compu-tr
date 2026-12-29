---
lesson: 12-dimensions-details
kind: tutorial
lang: en
title: "Dimensions that hold a design, and a wall detail"
objectives: [3.3.a, 3.3.b, 3.3.c, 3.3.d, 3.5]
minutes: 50
tool: bim.compu.tr
---

# Dimensions that hold a design, and a wall detail

In this lesson dimensions do more than measure. You draw six parallel walls, lock one distance, type another so that a
wall moves, and make four bays equal. You place each kind of dimension, make a dimension type of your own and change a
dimension's witness lines. Last, you draw a wall detail with lines, a hatched region, a masking region, a detail
component and insulation.

Keep to the sizes: the mirror task (5-mirror-task.md) checks the walls' positions.

You need: a browser tab with bim.compu.tr. Time: about 50 minutes.


## 1. Six walls

1. **New**. **Project name** `L12 Dimensions`, **Length unit** **cm**. Show the **Level 0** plan.
2. In the project tree, under **Wall**, press **…** next to **Brick 19 + plaster 2+2**. **Duplicate**, name
   `L12-WALL`, **OK**.
3. Choose **Wall**, the **Line** mode, type **Basic wall: L12-WALL**. Draw six walls from y = 0 to y = 600, one at a
   time (Esc after each): at x = 0, 300, 600, 900, 1200 and 1300. Number them in your head 1 to 6 from the left.

The sixth wall is 100 cm from the fifth. That distance is the design's rule: whatever happens to wall 5, wall 6 stays
100 cm from it.

## 2. A locked distance

1. Choose **Dimension ▸ aligned**. Click wall 5 (its centre line lights up), click wall 6, then click above the walls
   to place the dimension line (Tab, before a click, steps through the references under the pointer). It reads **100**.
2. Select the dimension. In its properties, **Segment 1** has a **lock** box: tick it. A small closed lock is drawn
   under the value.

A locked dimension is a rule, not a note: its value cannot be typed over, and the two walls keep that distance when
either of them is moved.

> **In BimApp this is called…** locking a permanent dimension: "lock dimensions so the dimension values cannot be
> changed", "preventing any change to the distance between its referenced components". A locked dimension is a
> constraint: "Lock a permanent dimension to create a constraint."
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 3. A typed value moves a wall

1. **Dimension ▸ aligned** again: click wall 1, then wall 5, and place the line above the first one. It reads
   **1200**.
2. Select the 1200 dimension. In its properties, **Segment 1** shows the value and, next to it, which of its two walls
   moves: leave the first choice (the dimension's second reference, wall 5). Type `1400` in the value, Enter.
3. Wall 5 moves 200 cm to the right, and wall 6 moves with it: the locked 100 holds. Wall 1 did not move: the typed
   value moves the element chosen next to it.
4. Select the 1400 dimension and lock it too.

> **In BimApp this is called…** changing a dimension value: "Select an element that the dimension references", click the
> value, type, Enter: "The element moves to satisfy the new dimension requirement." A locked dimension has to be
> unlocked before its value can be changed.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 4. Four equal bays

1. **Dimension ▸ aligned**: click walls 1, 2, 3, 4 and 5 in turn, then place the line above the others. One string of
   four segments: **300, 300, 300, 500**.
2. Select it and tick **Equal spacing (EQ)** in its properties. Walls 2, 3 and 4 move to x = 350, 700 and 1050, and
   the segments read **EQ**. Walls 1 and 5 stay where they are: the tool spaces the inner walls between the
   first and the last.
3. Select wall 1 and **Move** it 100 cm to the left. Walls 5 and 6 follow (the locks), and walls 2, 3 and 4 follow
   too, so the four bays stay equal. **Undo**.

> **In BimApp this is called…** an equality constraint: "An equality constraint appears as an EQ symbol near the
> dimension line" of a multi-segmented dimension; clicking it will "equalize the distances between the dimensioned
> model elements and constrain them"; the references "remain at equal distances from one another while this constraint
> is active". Clicking the EQ symbol again removes it ("with a slash through it").
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

Which walls move when equality is turned on, and what happens to a move that would break a constraint, are this tool's
rules (bim/docs/p2a-spec.md §5.3); the Vendor pages opened for this lesson do not say (sources.md D).

## 5. The other kinds

1. **Linear.** **Dimension ▸ linear**: click wall 1, then wall 6, and place it below the walls. It reads 1500: the
   distance along the plan's horizontal. Then click the upper end of wall 1 and its lower end (Tab until the end is
   lit) and place it to the left: 600, along the plan's vertical. A linear dimension measures along the horizontal or
   the vertical, whichever its references are across (our rule).
2. **Angular.** Choose **Detail line ▸ line**, type **Thin**: draw from (0, -300) to (300, -300) (Esc), then from
   (0, -300) to (260, -150). **Dimension ▸ angular**: click the first line, then the second, then click where the arc
   goes. It reads 30°.
3. **Radial and diameter.** **Detail line ▸ circle**: click the centre (700, -250), then (800, -250): radius 100.
   **Dimension ▸ radial**: click the circle, then where the dimension goes: R 100. **Dimension ▸ diameter**: Ø 200.

> **In BimApp this is called…** aligned ("between 2 or more parallel references or 2 or more points"), linear (after
> the second point, Spacebar aligns it "to the vertical or horizontal axis"), angular (a second component "not parallel
> to the first"), radial ("measure the radius of an arc") and diameter (a circle or arc). Dimensions "are view-specific".
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 6. A dimension type of your own

1. Select the 1500 dimension and press **Edit type**. The **Dimension** family's type shows **Tick mark** (**arrow**,
   **slash**, **dot**), **Line weight**, **Witness line extension (mm)**, **Text size (mm)**, **Text font**,
   **Decimal places** and **Units**.
2. **Duplicate**, name `L12-DIM`, **OK**. Set **Tick mark** to **slash** and **Text size (mm)** to `3`. **Apply**.
3. Select the 1500 and the 600 dimensions and choose `L12-DIM` in **Type**: both get slashes and bigger figures.
   The other dimensions keep their arrows.

> **In BimApp this is called…** *Dimension Type Properties*: *Tick Mark*, *Line Weight*, *Witness Line Extension*
> ("beyond the tick mark"), *Text Size*, *Text Font*, *Units Format* and others. A type is duplicated in its *Type
> Properties* dialog and given to placed elements with the *Type Selector*.
> https://example.invalid/removed-link

## 7. Witness lines

1. **Dimension ▸ aligned** from wall 2 to wall 3, placed below the walls: 350. (It is not locked: it only
   measures.)
2. Select it, choose **Witness lines ▸ add**, and click wall 4: the dimension now has two segments, 350 and 350.
3. **Witness lines ▸ delete**, click the witness line on wall 3: one segment again, 700. (The dimension's properties
   also list its **Witness lines**, each with **delete**.)
4. **Witness lines ▸ move**: click the witness line on wall 4, then click wall 5: 1050.
5. **Witness lines ▸ move** again: click the witness line on wall 2, point at wall 2 and press Tab until its left face
   is lit, click: the reference moves from the wall's centre line to its face, and the value changes by half the
   wall's thickness (11.5 cm). (A shorter way, for later: with the dimension selected, each witness line has a circle
   in its middle; a click steps a wall reference centre → interior face → exterior face, a drag drops it on another
   reference. A square under each value drags the text; **Reset dimension text position** puts it back.)

> **In BimApp this is called…** editing witness lines: *Edit Witness Lines*, "Click the element for which you want to
> add a new witness line"; to remove a reference, "delete their witness lines"; *Move Witness Line* drags it to another
> element, and left-clicking its control "toggles the reference point among the centerline, the interior face" and the
> exterior face of a wall.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

In this tool a witness line is moved by two clicks, and Tab chooses the reference (our rule, bim/docs/p2a-spec.md §11).

## 8. A wall detail

1. **New drafting view…**: **Name** `L12 Wall detail`, **Scale** 10, **Make**. It opens empty: a drafting view shows no model,
   only what you draw in it.
2. **Detail line ▸ line**, type **Wide**: two vertical lines 23 cm apart, from (0, 0) to (0, 100) and from (23, 0) to
   (23, 100): the faces of the wall.
3. **Filled region ▸ Rectangle**, type **Diagonal hatch**: a rectangle (2, 0) to (21, 100). It fills with diagonal
   hatching: the brick. Select it: its **Area** reads 0.19 m², read-only.
4. **Insulation**: in the strip, **Width** `10`; click (35, 0), then (35, 100). A row of loops appears. Select it and
   set **Bulge to width ratio (1/x)** to `2`: the loops get rounder.
5. **Detail component**, type **Break line: 20 cm**: click (-10, 100), then (50, 100): the top of the detail is cut
   off.
6. **Masking region ▸ Rectangle**: a rectangle (24, 40) to (34, 60). It hides what is under it (part of the insulation) and has no
   outline of its own. A place for a note: **Text ▸ click** inside it, `Vapour barrier`, with a one-segment **Leader** to (34, 50).
7. Change the view's scale to 1:5: the lines, hatch and break line grow with the model; the text keeps its size on
   paper.

> **In BimApp this is called…** the detailing tools of the Annotate tab: detail lines ("view-specific, like detail
> components and other annotations"), filled regions (a *Fill Pattern*; the area "is read-only and cannot be
> scheduled or tagged"), masking regions ("to obscure elements in a view"; "closed loops"), detail components (loaded
> families; "They scale with the model, rather than the sheet."), and insulation (*Insulation Width*, *Insulation
> Bulge to Width Ratio (1/x)*). A *drafting view* is for "details that are not part of the building model".
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 9. A constraint is not deleted by accident

Back in the **Level 0** plan, select the locked 100 dimension and press Delete. The tool asks whether to remove its
constraint too; answer **Cancel**. Deleting a dimension that holds a lock or EQ always asks, so that no rule is left
behind unseen (our rule). In BimApp, a warning says the constraint is not deleted with the dimension, and *Unconstrain*
removes it (sources.md A233).

## 10. Save, IFC and PDF

**Save** and **Download IFC**: the six walls are in the file at 0, 350, 700, 1050, 1400 and 1500 cm. Dimensions and
detail items are not: they belong to their views (bim/docs/ifc-map.md §8). With the plan active, **PDF**; then the same
for the drafting view.

## What you learned

- A dimension measures; a locked dimension or an EQ string is also a rule the model keeps.
- Typing a dimension's value moves the element you selected; a lock keeps another element with it.
- Five kinds: aligned, linear (horizontal or vertical), angular, radial, diameter.
- A dimension type sets the tick, the figures' size and the font of all its dimensions.
- Witness lines are the dimension's references: add, delete, move, or switch a wall's reference between centre and faces.
- Detailing is drawing: lines, regions, components and insulation that belong to one view and scale with the model.

Next: recipes (2-how-to.md), the parameters (3-reference.md), why (4-explanation.md), the mirror task (5-mirror-task.md).
