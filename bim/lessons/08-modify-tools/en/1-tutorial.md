---
lesson: 08-modify-tools
kind: tutorial
lang: en
title: "Modify tools: trim, align, offset, mirror, split, array, scale, pin, paste aligned"
objectives: [K08.b, K08.c, K08.d, K08.e, K08.f, K08.g, K08.h]
terms: [trim-extend, align, offset-tool, mirror, split, array, scale-tool, pin, paste-in-place]
minutes: 60
tool: bim.compu.tr
---

# Modify tools: trim, align, offset, mirror, split, array, scale, pin, paste aligned

In this lesson you start from walls that are drawn roughly and finish them with the modify tools: walls trimmed to
their corners, a wall aligned to a grid and copied at a distance, a wing mirrored, walls split, columns arrayed in a
line and in a circle, a wall scaled, a wall pinned, and two walls pasted to the level above. Lesson 05 (move, copy,
rotate) comes first.

Keep to the sizes: at the end you export the model and the lesson file check (step 11) measures it.

You need: a browser tab with bim.compu.tr. Time: about 60 minutes.

## 1. Project, grids, a wall type

1. **File menu** › **New project**; then **File menu** › **Project information…**: **Project name** `L08 Modify`, **Length unit** **cm**, **OK**.
2. In the **Level 0** plan, choose **Grid** and draw three vertical grids at x = 0, 500 and 1000 (from y = −100 to
   y = 700) and two horizontal ones at y = 0 and y = 600 (from x = −100 to x = 1100). Name the horizontal ones `A`
   and `B` (lesson 05, step 1).
3. In the Project panel, under **Families and types** › **Wall**, press **…** next to the basic wall's type: **Type
   editor**, **Duplicate**, name `L08-WALL`, **OK**, **Apply**.
4. Choose **Wall** and the type **Basic wall: L08-WALL** for every wall of this lesson. Its **Location line** is the
   wall centre, so the positions below are centre lines.

Where this lesson's modify tools are: while something is selected, in the selection bar under the drawing (**Move**,
**Copy**, **Rotate**, **Mirror**, **Align**, **Trim/Extend**, **Split**; the rare ones and those the bar has no room for
in its **More** menu). With nothing selected they are all in **All** › **Modify** (the 0 key); **Find a command**
(Ctrl K) finds them by name.

## 2. Trim/extend to a corner (K08.b)

1. Draw four walls that stop short of the corners, each on its own: (50, 0) → (950, 0); (1000, 50) → (1000, 550);
   (950, 600) → (50, 600); (0, 550) → (0, 50). Esc after each one.
2. Choose **Trim/Extend ▸ corner**. Click the bottom wall near its middle, then the right wall near its middle: both
   ends move to the crossing of their lines, and the corner closes.
3. Do the same for the other three corners. Click the part of each wall you want to keep: with walls that cross, the
   part on the other side of the corner is cut off.

## 3. Align a wall to a grid (K08.c)

1. Draw an inner wall from (480, 150) to (480, 450). It is 20 cm off grid 2.
2. Choose **Align**. Click grid 2 first: that is the reference, the line others are aligned to. Then click the inner
   wall's centre line: the wall moves sideways until its centre line lies on grid 2 (x = 500).
3. Try **Lock** in the tool options before the second click (Undo and align again): a lock keeps the two aligned.
   When grid 2 moves later, the wall goes with it. Remove the lock again, or keep it: the file check does not
   look at it (an IFC file does not carry a lock).

## 4. Offset a copy, then extend both walls (K08.c, K08.b)

1. Select the inner wall and choose **Offset**. In the tool options set **Distance** to `200` and tick **Copy**. Click
   the wall just to the right of its centre line: the side you click is the side the copy goes to. A copy stands at x = 700,
   from y = 150 to y = 450.
2. Choose **Trim/Extend ▸ multiple**. Click the top wall: that is the boundary. Then click the inner wall and the
   copy, each on its lower half: both are extended up to the top wall (y = 600).
3. Choose **Trim/Extend ▸ single**. Click the bottom wall (the boundary), then the inner wall: it is extended down to
   y = 0. The copy keeps its lower end at y = 150.

## 5. Mirror a wing (K08.d)

1. In the Project panel, under **Families and types** › **Column**, duplicate a type of **Rectangular column** as `L08-MIR` (lesson 05, step 3).
2. Place one `L08-MIR` column at (1250, 150) and set its **Rotation** to 30°.
3. Draw an arm wall from (1100, 100) to (1400, 100), on its own, away from the building.
4. Select the column and the arm wall. Choose **Mirror ▸ draw axis**. Keep copy on. Click (1100, 300), then
   (1400, 300): the axis is the building's middle line, y = 300.
5. A mirrored column stands at (1250, 450) and a mirrored arm at y = 500. Read the new column's **Rotation**: −30°
   (shown as 330°): a mirror image turns the other way, which a copy would not.

**Mirror ▸ pick axis** does the same with a line that is already there: a grid, a wall's line, a line. Here there is
no line on y = 300, which is why you drew one.

## 6. Split, with and without a gap (K08.e)

1. Choose **Split** and click the right wall at (1000, 300). It is now two walls, 0–300 and 300–600, touching.
2. Choose **Split with gap**, type `2` as the gap, and click the bottom wall at (250, 0). It is now two walls with a
   2 cm gap between them.
3. Select each piece: each is its own wall, with its own instance values.

## 7. Arrays: in a line and in a circle (K08.f)

1. Duplicate two more column types: `L08-LIN` and `L08-RAD`.
2. Place one `L08-LIN` column at (0, −200). Select it, choose **Array ▸ linear**. In the tool options set **Number**
   to `5` and choose **to the second**. Click the column's centre, move to the right, type `300`, Enter. Five
   columns stand 300 cm apart, from x = 0 to x = 1200. In this tool the number is the number of columns in all,
   the first one included: count them.
3. Place one `L08-RAD` column at (−300, 300). Select it, choose **Array ▸ radial**, **Number** `6`, **to the
   second**. Click the centre of rotation at (−500, 300) (another click moves it), then type the angle `60` and press
   Enter. Six columns stand on a circle of radius 200 cm, 60° apart.
4. With **to the last** instead, the distance or angle you give is the whole span, shared by the steps between the
   first and the last; a whole turn (360°) is shared by all six, so the last does not land on the first.
   An angle that would put a copy on the original (360° with **to the second**) is refused.

## 8. Scale a wall (K08.g)

1. Draw a wall from (200, 900) to (500, 900): 300 cm.
2. Select it, choose **Scale**, set **Factor** to `2`. Click its start (200, 900): that is the origin, the point
   that stays. The wall now runs to (800, 900): 600 cm. Its thickness did not change: scaling changes positions and
   lengths, not a wall type.

## 9. Pin a wall (K08.h)

1. Select the left wall and choose **Pin / Unpin**: it is pinned. Try **Move**: the tool refuses, the wall is pinned. Try **Scale** or
   **Offset** without copy: refused too.
2. Delete it: the tool asks whether to unpin and delete. Say no.
3. **Pin / Unpin** again unpins it when you want to edit it again. (Leave it pinned now: a pin is not in the IFC file.)

## 10. Copy and paste aligned to another level (K08.h)

1. Select the two inner walls (x = 500 and x = 700). Choose **Copy to clipboard**.
2. Choose **Paste aligned ▸ to selected levels**, tick **Level 1** in the tool options and press **Paste**. Open the **Level 1** plan: the two walls stand
   in the same plan positions, on Level 1, with the same height.
3. The other choices: same place (the same level and position: a copy on top of the original), this view and
   selected views (annotation only, P2a lesson 11), picked level (in an elevation view, lesson 09).

## 11. Save and export IFC4

**File menu** › **Save to file**, then **File menu** › **Download IFC**. Open the lesson file check (`app/check/?lesson=08`) and drop the file on it: it measures
the corners, the inner walls, the mirrored wing, the gap, the arrays, the scaled wall and the walls on Level 1. Every
line should be green; a red line names the step to do again. The file does not leave your computer.

## What you learned

- Trim/extend works on the lines of walls: to a corner, one to a boundary, several to a boundary; the part you click
  is kept.
- Align moves an element onto a reference you click first; offset moves or copies it a typed distance to the side the
  pointer is on.
- A mirror image is not a copy: its rotation turns the other way.
- Split makes two independent elements, touching or with a gap.
- An array repeats an element by a step (second member) or over a span (last member).
- Scale changes lengths and positions about an origin, not thicknesses.
- A pin stops edits; paste aligned keeps the plan position on another level.
