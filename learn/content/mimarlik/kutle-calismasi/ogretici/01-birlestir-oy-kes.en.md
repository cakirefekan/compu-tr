---
title: Join, carve, cut
slug: join-carve-cut
summary: Join two boxes, carve a courtyard with a third and see inside the solid with a section.
time: 20 min
---
In this tutorial you will build a small building's mass: a 12 m × 8 m block, 6 m high, a 3 m high wing beside it and a 4 m × 4 m courtyard in the middle of the block. You start with three boxes and make one solid of them with **Union** and **Difference**. What these operations do is in the explanation [Boolean operations](~/aciklama/boolean-islemleri).

## Place the block

Press **Box**: a 1 m box comes into the scene and stays selected. In the panel, pressing **Enter** after each value:

- **Name:** `Block`
- **Size:** X `12`, Y `8`, Z `6`

Leave **Position** at 0, 0, 0: a box's position is the middle of its base, so the block runs from −6 to 6 in x and from −4 to 4 in y, and rises 6 m from the ground. Under the panel it says *6 faces · volume 576 m³*.

## Add the wing

Press **Box** again. The new box is put beside the block. In the panel:

- **Name:** `Wing`
- **Size:** X `6`, Y `4`, Z `3`
- **Position:** X `8`, Y `2`, Z `0`

The wing runs from 5 to 11 in x and from 0 to 4 in y: it goes 1 m into the block.

Now join the two. In the **Outline**, click **Block**, then hold Shift and click **Wing**; both are selected. Press **Union**. The two boxes become one solid and take the name of the one you selected first, **Block**. The panel says *volume 636 m³*: 576 + 72 − 12. The 1 m × 4 m × 3 m piece where the two boxes overlap counts once when they are joined.

## Carve the courtyard

Place one more box:

- **Name:** `Courtyard`
- **Size:** X `4`, Y `4`, Z `8`
- **Position:** X `0`, Y `0`, Z `-1`

The courtyard runs through the middle of the block and stands out 1 m below and above it. Letting the cutting box pass the solid it cuts is a good habit: no faces lie exactly on each other, and the question of which side the boundary stays on does not come up.

In the outline, click **Block** first, then **Courtyard** with Shift, and press **Difference**. The order matters: the others are taken from the one selected first. The courtyard box disappears; in its place a void runs through the block from top to bottom. The panel says *volume 540 m³ · Difference* and *Closed solid*: the solid is still watertight.


## Look inside with a section

From outside, only the courtyard's mouth shows. To see inside, cut the solid.

1. Choose the **Section** tool and click the block's long face in front of you (its south face). The model is cut by a plane parallel to that face; what lies in front of the plane is not drawn.
2. The section bar opens below: **Y** is chosen and the box shows where the plane is (about −3.7 m, depending on where you clicked). Type `1` in the box and press **Enter**: the plane goes to y = 1 m, through both the courtyard and the wing.
3. Turn the view a little. The cut faces fill in grey: the 6 m block's walls, the 4 m wide courtyard in the middle, the 3 m wing on the right.
4. **⇄** in the bar shows the other side of the plane; the eye button looks square at the section, flat. **×** closes the section.

:::compu3d data-title="Mass" data-height="700" data-tools="box union difference intersection section select delete"
Join the 12 × 8 × 6 m Block with the 6 × 4 × 3 m Wing (at 8, 2, 0); take the 4 × 4 × 8 m Courtyard (at 0, 0, -1) out of its middle; then cut the solid at y = 1 m.
```json
{"unit":"m","objects":[]}
```
```check
count = 1
closed(Block) = yes
made(Block) = difference
volume(Block) = 540 ± 1
size(Block) = 17 x 8 x 6
section = y
section(y) = 1 ± 0.05
```
:::

A section does not touch the model: it only changes how it looks. The task's check looks at the solid and at where the section is; press **Check** while the section is at y = 1 m. If you close the section, the check fails. Where a section stands in architectural drawing is in the explanation [Plan, section and elevation](/mimarlik/mimari-modelleme/aciklama/plan-kesit-gorunus).

## Try it

When the task is done, try **Intersection**: place a box, let it overlap a corner of the block, select the block first and then the box, and press **Intersection**. Only what the two solids have in common is left. Ctrl+Z takes it back.

## What you learned

- A box's size and position are typed in the panel; its position is the middle of its base.
- **Union** makes the selected solids one; the overlap counts once.
- **Difference** carves the others out of the one selected first; letting the cutting solid stand out of the one it cuts is a good habit.
- A **Section** shows the inside without changing the model; the plane's place is typed in the section bar.
