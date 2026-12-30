---
title: The storey chain
slug: storey-chain
summary: Change the ground floor's height; see what follows, and bring the stair back within the rule.
time: 15 min
---
In this last tutorial you will change one number: the ground floor's height. Everything that depends on it follows: the upper storey, the walls, the room, the windows, the roof, the columns and the stair. Which object follows which is a parametric model's chain. The chain can also break a rule; fixing it is up to you.

If you finished the previous tutorial, the scene starts with your house; if not, with the same one.

## Raise the ground floor

1. Scroll down the **Outline** and click **Ground floor**. In the panel, **Floor to floor** is 3 m and **Floor level** is 0.
2. Type `3.2` in **Floor to floor** and press **Enter**.

Look at what changed:

- **Floor 1** rose from +3.00 to +3.20; everything in it, its windows and its roof, rose with it.
- The ground floor's walls and the Living room grew from 2.8 m to 3 m: they reach up to the slab above them.
- The columns grew from 3 m to 3.2 m: they were storey high.
- The stair's rise became 3.2 m.
- The upper storey's walls stayed at 2.8 m: their storey did not change.

## Bring the stair within the rule

Press **Plan** and click the stair's first steps, which show hatched in the cut. In the panel the number of risers is now 18: with 17, each riser would have been 18.8 cm, so the tool raised the number to 18. The riser is 17.8 cm, within its limit. But the flight kept its length of 4.56 m; divided by 17 treads, each tread fell to 26.8 cm, and the panel marks it below its limit of at least 27 cm. The tool does not lengthen the flight by itself: where a longer flight would reach is for you to decide.

A stair with 18 risers has 17 treads; if each is to be at least 27 cm, the flight must be at least 17 × 0.27 = 4.59 m. Type `4.6` in **Length of the flight** and press **Enter**. The tread becomes 27.1 cm; riser, tread and 2R+G are all within their limits. The flight grows 4 cm to the east; there are still more than 80 cm to the East Wall.

:::compu3d data-title="Storey chain" data-height="700" data-tools="select" data-from="~/ogretici/tekrar" data-scene="/sahneler/p-ev-4.en.json"
Make the Ground floor's floor-to-floor height 3.2 m; then make the stair's flight 4.6 m long to bring the tread back within its limit.
```check
position(Storey "Floor 1") = 0, 0, 3.2
height(Wall "South Wall") = 3
height(Room "Living room") = 3
height(Wall "South Wall 2") = 2.8
height(Column "Column") = 3.2
area(Stairs) = 4.6 ± 0.02
```
:::

## What you learned

- A storey carries the level and height of what is in it: when its height changes, what is above moves and what reaches it grows.
- The chain changes only what is tied: the upper storey's walls are tied to their own storey.
- A change can break a rule; the tool reports it, the decision is yours.

This is where the parametric behaviour the lesson frames can teach ends. Working sizes out from one another with formulas is in the full tool, in a group's or library item's **Attributes**; when it comes to the lesson frames, this path will go on with a new course.
