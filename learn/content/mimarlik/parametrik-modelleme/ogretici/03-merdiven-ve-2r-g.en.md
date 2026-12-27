---
title: Stairs and 2R+G
slug: stairs-and-2r-g
summary: Put a stair from the ground floor to the upper one; change its number of risers and read the stair rule.
time: 15 min
---
In this tutorial you will put a stair in the house, from the ground floor up to the upper one. A stair is a good example of a parametric object: you give only where the first step goes and how many risers it has; the riser height, the tread depth and the flight's length are worked out from the storey height. The tool also checks the results against the stair rule.

If you finished the previous tutorial, the scene starts with your house; if not, with the same one.

## Put in the stair

1. Press **Plan** among the view buttons.
2. Choose the **Stairs** tool. Bring the mouse over the plan: dashed lines show the stair's footprint. The stair first runs north; the room is only 3.75 m deep that way and the stair does not fit. Press the **right arrow** key once: the footprint turns east.
3. Click the first step in the room's south-west corner, close to the West Wall's inner face, so that the stair runs east along the south wall.

The tool puts the stair on the Ground floor and cuts its well in the slab above. If the stair runs through a wall, the tool says so: undo (Ctrl+Z) and click a little further in.

## Change the number of risers

Press **Esc**, then click the stair with the **Select** tool. In the panel, **Number of risers** is 19, and under it every value is shown with its limit: riser 15.8 cm (at most 18), tread 30 cm (at least 27), 2R+G 61.6 cm (between 60 and 64).

1. Type `16` in **Number of risers** and press **Enter**. The tool refuses: it says that at this storey height a stair has 17 to 21 risers. With 16, each riser would be 18.75 cm.
2. Type `17` and press **Enter**. The riser becomes 17.6 cm, the tread 28.5 cm, 2R+G 63.8 cm; all three within their limits. The flight gets shorter.

:::compu3d data-title="Stairs" data-height="700" data-tools="stairs select" data-from="~/ogretici/tipler-ve-esler" data-scene="/sahneler/p-ev-2.en.json"
Put a straight stair on the Ground floor, running east along the south wall, and give it 17 risers.
```check
count(Stairs, storey = "Ground floor") = 1
area(Stairs) = 4.56 ± 0.02
```
:::

2R+G is two riser heights plus one tread depth; on a comfortable stair it is close to the length of a step. Why these limits are there: [Rules report, they do not fix](~/aciklama/kurallar-raporlar).

## What you learned

- On a stair you give the place and the number of risers; riser, tread and flight length come from the storey height.
- The tool either refuses a value that breaks a rule or shows it with its limit.
- A stair cuts its own well in the slab above it.
