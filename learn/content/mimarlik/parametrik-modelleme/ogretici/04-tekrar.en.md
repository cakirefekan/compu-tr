---
title: "Repetition: a row of columns"
slug: repetition
summary: Put a column exactly in place, move a copy, and make an evenly spaced row with x4.
time: 10 min
---
In this tutorial you will make a row of five columns in front of the house's south front, as if they were to carry a canopy or a pergola. You will not place the five one by one: you will place one, move a copy, and have the tool repeat that step. The copies are twins; you can change their sizes together.

If you finished the previous tutorial, the scene starts with your house; if not, with the same one.

## Put the first column in place

1. Press **Plan**, choose the **Column** tool and click south of the house, about 1 m in front of the front. The column is 30 × 30 cm and storey high.
2. Press **Esc**. The column stays selected. In the panel, set **Position** to `0` and `-1` (X and Y; **Enter** after each): the column is in line with the West Wall's axis, 1 m in front of the south wall's axis.

## Copy and repeat

1. Press **Duplicate**: a twin of the column comes beside it, selected.
2. In the panel, set the copy's X to `1.5`: there are 1.5 m between the two columns.
3. Type `x4` in the **Value** box under the view and press **Enter**.

The tool repeats the last step (moving the copy 1.5 m east) until there are four copies: with the first column, five in all, the last at X = 6, in line with the East Wall's axis. Had you typed `x5` there would be six columns: the number counts the copies, the one you moved included.

:::compu3d data-title="Row of columns" data-height="700" data-tools="column duplicate move select" data-from="~/ogretici/merdiven-ve-2r-g" data-scene="/sahneler/p-ev-3.en.json"
South of the house, make a row of five columns 1.5 m apart, starting at (0; −1).
```check
count(Column) = 5
twins(Column "Column") = 5
position(Column "Column") = 0, -1, 0
position(Column "Column 5") = 6, -1, 0
```
:::

If you select a column and change its **Width** in the panel, the tool asks whether the change is for that one alone or for all five of its type: the columns in the row are twins, like the windows.

## What you learned

- An exact place is typed in the panel, not given with the mouse.
- After moving a copy, `x4` repeats that step to make four copies.
- Duplicated objects are twins.
