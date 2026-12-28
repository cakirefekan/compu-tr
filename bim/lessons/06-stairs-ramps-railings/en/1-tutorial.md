---
lesson: 06-stairs-ramps-railings
kind: tutorial
lang: en
title: "A stair, a ramp and their railings"
objectives: [1.6.a, 1.6.b, 1.6.c]
minutes: 50
tool: bim.compu.tr
---

# A stair, a ramp and their railings

In this lesson you place a straight stair from one level to the next, look at how its risers are worked out, give it
a landing and take it away again; then a ramp that rises half a metre, which the tool first refuses as too steep;
then railings: two on the stair, two on the ramp, one drawn by hand on the upper level and changed afterwards.

Keep to the same sizes: the mirror task (5-mirror-task.md) asks for the same stair, ramp and railings in BimApp.

You need: a browser tab with bim.compu.tr. Time: about 50 minutes.

## 1. A new project

**New**. Set **Project name** to `L06 Stair` and **Length unit** to **cm**. **Level 0** is at ±0, **Level 1** at
+300 cm. Show the **Level 0** plan.

## 2. A straight stair

1. Choose **Stair**; the **Type** selector shows **Straight stair: Concrete**.
2. Click the stair's bottom end at (0, 0). Move the pointer straight up, type `448`, Enter. The stair is placed along
   that line, climbing in the direction you drew.
3. Select it and read its **Instance parameters**: **Bottom level** **Level 0**, **Upper level** **Level 1**, so
   **Height** is 300 cm (worked out, not typed). **Number of risers** is 17 and **Riser height** 17.65 cm:
   300 / 18 is 16.7, and the tool takes the next whole number of risers so that no riser is higher than the type's
   **Highest riser** (18 cm). **Tread depth** is 28 cm, **Width** 120 cm.
4. Count the run: 17 risers make 16 treads (the floor of Level 1 is the last step), 16 × 28 = 448 cm. That is why you
   drew 448.

Now break it on purpose:

- Set **Number of risers** to `15`. The risers become 20 cm, and the **Warnings** block says **The risers are higher
  than the highest allowed**. Set it back to `17`.
- Set **Tread depth** to `25`: **The treads are shallower than allowed** (the type's **Shallowest tread** is 28 cm).
  Set it back to `28`.

> **In BimApp this is called…** the *Stair* tool (Architecture tab › Circulation), with a *Run* component and the
> *Straight* run tool: you click the start point and the end point of the run. The stair's *Base Level*, *Top Level*
> and offsets are instance properties; "The number of risers is calculated based on the height between levels." The
> *Actual Riser Height* is read-only and is "equal to or less than" the type's *Maximum Riser Height*; *Actual Tread
> Depth* is an instance value, *Minimum Tread Depth* a type value.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 3. A landing, and back

1. Set **Landing after tread** to `8`. The stair now has two runs with a landing between them, as long as the stair is
   wide (120 cm). The **Warnings** block says **The drawn line is shorter than the stair's run**: the run is now
   16 × 28 + 120 = 568 cm.
2. In the **Shape** block, set the **End** y to `568`. The warning goes.
3. The mirror task's stair has no landing: set **Landing after tread** back to `0` and the **End** y back to `448`.

> **In BimApp this is called…** a *landing* component. With *Automatic Landing* (on by default), two runs drawn to
> reach the next level get a landing between them; "The default landing depth is the same as the run width."
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 4. A ramp, too steep first

1. Choose **Ramp** (type **Straight ramp: Concrete**). Click (300, 0), move straight up, type `600`, Enter.
2. Select it. Its **Upper level** is **Level 1**: it would rise 300 cm over 6 m. The **Warnings** block says **The
   ramp is steeper than allowed: 1/2 > 1/12**, against the type's **Steepest slope (1/x)** of 12, and also **A
   landing is needed for this rise** (300 cm is more than the type allows without a landing, step 4).
3. Set **Upper level** to **Level 0** and **Top offset** to `50`. Now it rises 50 cm over 600 cm: 1/12, just allowed,
   and the warning goes. **Length** reads 600 cm.
4. The type's **Most rise without a landing** is 75 cm: a ramp rising more than that would be warned that it needs a
   landing.
5. The same ramp by its boundary. Choose **Ramp** and the **Sketch a boundary** mode. Click (600, 0) and (720, 0):
   that is the start edge, the ramp's bottom end, 120 cm wide. Then click the far edge, anywhere at y = 600: a second
   ramp, 120 cm wide and 600 cm long, the shape of the first. Select it and compare its **Width** and **Length**.
   Then **Undo** (Ctrl+Z): the mirror task has one ramp. (The tool's boundary is always a straight rectangle.)

> **In BimApp this is called…** the *Ramp* tool: you sketch the ramp's run with *Line* and finish edit mode. Vendor
> own tip: "The default settings for the Top Level and Top Offset properties may make the ramp too long"; set *Top
> Level* to the current level and a lower *Top Offset*. The type's *Ramp Max Slope (1/x)* "Sets the value for the run
> (x) to define the maximum slope for the ramp", and *Maximum Incline Length* is the most rise before a landing is
> required.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

> **In BimApp this is called…** sketching by boundary: "For more control when designing ramps, sketch the run of the
> ramp using the Boundary and Riser tools", and "After creating a ramp, you can edit its boundaries." The page gives
> no steps for those tools, so the lesson does not teach them as BimApp; it only names them.
> https://example.invalid/removed-link

## 5. A railing type

1. In the project tree, under **Railing**, press **…** next to **Steel 100**. **Duplicate**, name `L06-RAIL`, **OK**.
2. On **Type parameters**, **Railing height** is 100 cm, **Post spacing** 12 cm, **Rail size** 5 cm. Keep them;
   **Apply**.

## 6. Railings on the stair and on the ramp

1. Choose **Railing**, the **On a stair** mode, type **Railing: L06-RAIL**.
2. Click the left half of the stair: a railing runs along its left side and climbs with it. Click the right half: the
   second railing.
3. Do the same on the ramp: one click on each half. (The mode is called **On a stair** but takes ramps too.)
4. Select one of them: its **Instance parameters** have no path to edit. A railing on a stair belongs to the stair:
   move the stair and it follows; delete the stair and it goes too.

> **In BimApp this is called…** *Place on Stair/Ramp* (Railing drop-down): choose the railing type, then "Select the
> host component in the drawing area." A railing can also be created with the stair: by default, "a railing is
> automatically created when you create a run" (the *Railing* tool of the stair lets you choose *None*).
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 7. A railing drawn by hand, then changed

1. Show the **Level 1** plan. Choose **Railing**, the **Line** mode.
2. Click (−60, 448), (−60, 600), (60, 600), then Enter: a guard around the top of the stair, on Level 1.
3. Select it. The **Shape** block lists the path's three points. Change point 3's x from 60 to `160`: the last
   segment gets longer.
4. Press **+** on row 1 (**Add a point after this one**): a point appears half way between points 1 and 2. Remove it
   again with **×** (**Remove the point**).

> **In BimApp this is called…** *Sketch Path* (Railing drop-down): you sketch the path and finish edit mode. To change
> it later: select the railing, *Edit Path*, and use the Draw tools. The type's *Railing Height* is "The height of the
> top-most rail in the railing system."
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 8. Save and export IFC4

**Save**, then **Download IFC**. The stair carries its number of risers, riser height and tread depth in IFC's stair
property set; the five railings carry their height.

## What you learned

- A stair is set by two levels; the number of risers follows from the height and the type's highest riser, the run
  from the treads.
- A landing lengthens the run by the stair's width.
- A ramp's slope is its rise over its length; the type says how steep it may be.
- A railing either belongs to a stair or ramp and follows it, or has its own path on a level that you edit point by
  point.

Next: recipes (2-how-to.md), the parameters (3-reference.md), why (4-explanation.md), the mirror task (5-mirror-task.md).
