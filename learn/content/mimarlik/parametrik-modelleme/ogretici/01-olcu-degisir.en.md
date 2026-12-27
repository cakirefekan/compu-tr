---
title: Change a size, the model follows
slug: change-a-size
summary: Change the roof's form and pitch and the windows' width; the model rebuilds itself.
time: 15 min
---
In this tutorial you will change two things in the two-storey house from the architectural modelling course, by their sizes: the roof and the windows. You will delete and redraw nothing. What you change is a number; the roof's timbers, the openings in the walls and the window frames are rebuilt from it. That is parametric modelling: editing not the shape but the sizes that make it.

If you finished the last tutorial of the architectural modelling course, the scene starts with your house; if not, with the same one.

## Change the roof

Click the roof in the top or perspective view (or **Roof** in the outline). In the panel, under **Sizes**, you see its form, pitch and overhang: the tool put on a hip roof with an 18° pitch.

1. Set **Roof form** to **Gable**.
2. Type `30` in **Pitch** and press **Enter**.

The roof is rebuilt: two sloping faces, triangular gables at the ends, and the rafters and purlins inside at the new pitch. Look from the side (**Side**): the ridge has risen.

## Widen the windows

Click a window in the outline. The panel reads **Type 6 twins**: the house's six windows are of one type, because they all came from the library with the same sizes, and the upper ones were copied with "Copy storey on top".

1. Under **This change:**, choose **All 6 windows of this type**.
2. Type `1.4` in **Width** and press **Enter**.

All six windows become 1.4 m wide, and so do their six openings in the walls. Had you changed just one, that window would have split off into a type of its own: you will do that in the next tutorial.

:::compu3d data-title="Sizes" data-height="700" data-tools="select" data-from="/mimarlik/mimari-modelleme/ogretici/tip-kat-ve-cati" data-scene="/sahneler/p-ev.en.json"
Make the roof a gable roof with a 30° pitch; make all six windows 1.4 m wide together.
```check
twins(Window "Window") = 6
length(Window) >= 1.4
length(Window) <= 1.5
height(Roof) = 7.93 ± 0.05
```
:::

## What you learned

- In a sized object what you change is numbers; the geometry is made again from them.
- Objects of one type share a size: applying a change to all of them is a choice.
- A window's opening is not drawn in the wall separately: when the window changes, so does its opening.
