---
lesson: 06-stairs-ramps-railings
kind: tutorial
lang: en
title: "A stair, a ramp and their railings"
objectives: [K06.a, K06.b, K06.c]
terms: [stair, stair-run, landing, riser, tread, ramp, railing, sketch]
minutes: 50
tool: bim.compu.tr
---

# A stair, a ramp and their railings

In this lesson you place a straight stair from one level to the next, look at how its risers are worked out, give it
a landing and take it away again; then a ramp that rises half a metre, which the tool first refuses as too steep;
then railings: two on the stair, two on the ramp, one drawn by hand on the upper level and changed afterwards.

Keep to the same sizes: at the end you export the model, and the lesson file check looks for this stair, ramp and
these railings.

You need: a browser tab with bim.compu.tr. Time: about 50 minutes.

## 1. A new project

**File menu** › **New project**; then **File menu** › **Project information…**: **Project name** `L06 Stair`, **Length unit** **cm**, **OK**. **Level 0** is at ±0, **Level 1** at
+300 cm. Show the **Level 0** plan.

## 2. A straight stair

1. Choose **Stair**; the **Type** selector shows **Straight stair: Concrete**.
2. Click the stair's bottom end at (0, 0). Move the pointer straight up, type `448`, Enter. The stair is placed along
   that line, climbing in the direction you drew.
3. Select it and read its **This element's values**: **Bottom level** **Level 0**, **Upper level** **Level 1**, so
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

## 3. A landing, and back

1. Set **Landing after tread** to `8`. The stair now has two runs with a landing between them, as long as the stair is
   wide (120 cm). The **Warnings** block says **The drawn line is shorter than the stair's run**: the run is now
   16 × 28 + 120 = 568 cm.
2. In the **Shape** group, set the **End** y to `568`. The warning goes.
3. The lesson's stair has no landing: set **Landing after tread** back to `0` and the **End** y back to `448`.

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
   Then **Undo** (Ctrl+Z): the lesson's model has one ramp. (The tool's boundary is always a straight rectangle.)

## 5. A railing type

1. In the Project panel, under **Families and types** › **Railing**, press **…** next to **Steel 100**. **Duplicate**, name `L06-RAIL`, **OK**.
2. On **The type's values**, **Railing height** is 100 cm, **Post spacing** 12 cm, **Rail size** 5 cm. Keep them;
   **Apply**.

## 6. Railings on the stair and on the ramp

1. Choose **Railing**, the **On a stair** mode, type **Railing: L06-RAIL**.
2. Click the left half of the stair: a railing runs along its left side and climbs with it. Click the right half: the
   second railing.
3. Do the same on the ramp: one click on each half. (The mode is called **On a stair** but takes ramps too.)
4. Select one of them: its **This element's values** have no path to edit. A railing on a stair belongs to the stair:
   move the stair and it follows; delete the stair and it goes too.

## 7. A railing drawn by hand, then changed

1. Show the **Level 1** plan. Choose **Railing**, the **Line** mode.
2. Click (−60, 448), (−60, 600), (60, 600), then Enter: a guard around the top of the stair, on Level 1.
3. Select it. The **Shape** group lists the path's three points. Change point 3's x from 60 to `160`: the last
   segment gets longer.
4. Press **+** on row 1 (**Add a point after this one**): a point appears half way between points 1 and 2. Remove it
   again with **×** (**Remove the point**).

## 8. Save and export IFC4

**File menu** › **Save to file**, then **File menu** › **Download IFC**. The stair carries its number of risers, riser height and tread depth in IFC's stair
property set; the five railings carry their height. Drop the file on the lesson file check page
(`app/check/?lesson=06`): it reads the stair (17 risers, its rise), the ramp's rise and the five railings of L06-RAIL
with their height, and lists what does not match yet. The file does not leave your computer.

## What you learned

- A stair is set by two levels; the number of risers follows from the height and the type's highest riser, the run
  from the treads.
- A landing lengthens the run by the stair's width.
- A ramp's slope is its rise over its length; the type says how steep it may be.
- A railing either belongs to a stair or ramp and follows it, or has its own path on a level that you edit point by
  point.

Next: recipes (2-how-to.md), the parameters (3-reference.md) and why (4-explanation.md).
