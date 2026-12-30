---
title: The house on a plot
slug: house-on-a-plot
summary: Draw a plot around the house, enter its zoning limits and bring the house inside the setbacks.
time: 15 min
---
A building does not stand on empty ground but on a plot. The plot's zoning says how much can be built on it and where. In this tutorial you will draw a 14 m × 15 m plot around your two-storey house, enter its zoning limits and read what the tool works out. The ideas are in the explanation [Site coverage and floor area ratio](~/aciklama/taks-ve-kaks).

If you finished the previous tutorial, the scene starts with your house; if not, with the same house.

Let the plot's zoning be this (the values are chosen for this exercise; a real plot's are in its zoning document):

| Limit | Value |
|---|---|
| Front setback (on the road, south) | 5 m |
| Side setback | 3 m |
| Rear setback | 3 m |
| Site coverage | 0.20 |
| Floor area ratio | 0.30 |
| Maximum height | 9.50 m |

## Draw the plot

The roof covers the house, so first choose **Plan** in the view bar: the plan cuts the building at 1.2 m and the walls' corners show. Then choose the **Plot** tool.

1. Click the walls' south-west outer corner (the house's lower left corner); the point snaps to it.
2. Move the mouse to the right, type `14` and press **Enter**.
3. Move the mouse up, type `15`, **Enter**.
4. To the left, `14`, **Enter**.
5. Click the first corner: the plot closes.

The view may move back as you draw; if you cannot find the first corner, zoom out a little with the wheel. The plot shows green; the dashed red line in it is the **buildable area**, what is left inside the setbacks. The house stands in the plot's corner, outside that area.

The first edge you draw counts as the road: the front setback is measured from it. The panel's **Edge on the road** list shows the four edges with their lengths: edge 1, south, 14 m; edge 2, east, 15 m; edge 3, north, 14 m; edge 4, west, 15 m.

## Enter the zoning

With the plot selected, the panel's setbacks are already 5, 3 and 3 m: the tool's starting values are this plot's. Enter the other three limits, pressing **Enter** after each:

- **Site coverage (max):** `0.20`
- **Floor area ratio (max):** `0.30`
- **Maximum height:** `9.5`

The **Zoning** table at the bottom of the panel now shows the plot's figures:

- **Plot area** 210 m², **Footprint** 26.56 m² (the ground floor's gross area).
- **Site coverage** 0.13 / 0.2 and **Floor area ratio** 0.25 / 0.3: both **fit**. The floor area ratio adds up both storeys: 2 × 26.56 / 210.
- **Building height** 6.8 / 9.5 m, **fits**. The tool measures the height from the plot's level to the building's highest point, here the roof's ridge.
- **Setbacks**: **over**. Under it are the things outside the setbacks: walls, windows, the slab, the roof.

## Bring the house inside the setbacks

In real life the plot stays where it is and the building moves. In the model you get the same result by moving one thing: move the plot 4 m west and 5.5 m south, and the house has moved 4 m east and 5.5 m north in the plot.

1. If the plot is not selected, click an empty spot of it, then choose the **Move** tool.
2. Click one of the plot's corners as the base point.
3. Type `-4; -5.5; 0` and press **Enter**: −4 in x, −5.5 in y, 0 in z.

The house comes inside the dashed line and **Setbacks** turns to **fits**. The walls are now 5.5 m from the road and 4 m from the west boundary; the roof's 50 cm overhang is a little further out, and the tool measures overhangs too.

:::compu3d data-title="Plot" data-height="700" data-tools="parcel select move" data-from="~/ogretici/tip-kat-ve-cati" data-scene="/sahneler/p-ev.en.json"
Starting at the walls' south-west outer corner, draw a 14 m × 15 m plot; enter site coverage 0.20, floor area ratio 0.30 and maximum height 9.5; move the plot by -4; -5.5; 0 to bring the house inside the setbacks.
```check
count(Plot) = 1
width(Plot) = 14
depth(Plot) = 15
limit(taks) = 0.20
limit(kaks) = 0.30
limit(hmax) = 9.5
taks() <= parsel
kaks() <= parsel
hmax() <= parsel
cekme() = yes
```
:::

## Is there room for one more storey?

You can try the limits by hand too. A site coverage of 0.20 on this 210 m² plot means at most 42 m² of footprint; the house's footprint is 26.56 m². A third typical floor would bring the floor area ratio to 3 × 26.56 / 210 = 0.38, over 0.30. So on this plot this house can have two storeys at most; for more floor area the footprint has to grow, not the storeys, and only up to 42 m².

## What you learned

- A plot is drawn by clicking its corners; the first edge drawn counts as the road.
- The setbacks give the buildable area; the tool measures walls, slabs and overhangs against it.
- Site coverage is the footprint over the plot's area; the floor area ratio is all the storeys' gross areas added up over the plot's area. The building's height is measured from the plot's level to its highest point.
- Moving a building in its plot and moving the plot the other way give the same result where they stand to each other.
