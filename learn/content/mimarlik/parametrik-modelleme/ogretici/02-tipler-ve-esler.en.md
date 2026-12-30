---
title: Types and twins
slug: types-and-twins
summary: Split one window off into a type of its own, name it, then make another window its twin.
time: 15 min
---
In this tutorial you will set one window apart from the others, then make another window its twin. In the last tutorial the six windows were of one type: changing one changed all. In a real house some windows differ; a bathroom's or a stair's window is narrower. A type is the set of sizes an object shares with others; a twin is another object of the same type.

If you finished the previous tutorial, the scene starts with your house; if not, with the same one.

## Split a window off

To see the ground floor's windows, press **Plan** among the view buttons: the tool cuts the house 1.2 m above the ground floor, and the windows show in the walls.

1. Click the window in the North Wall (on the plan's top edge). The panel reads **Place: Ground floor**, **Attached to: North Wall**.
2. Type `Small window` in the **Name** box and press **Enter**.
3. Under **This change:**, keep **Just this window** chosen. Type `0.8` in **Width** and press **Enter**.

The window and its opening narrow. The panel no longer shows a number of twins: this window has split off into a type of its own. The other five windows are still twins of one another.

## Make another its twin

The upper storey's north window should be small too. Rather than making it 0.8 m by hand, make it a twin of Small window, so that from now on the two change together.

1. Raise the plan cut to the upper storey: type `4.2` in the **h** box on the plan bar and press **Enter**.
2. With Small window still selected, **Shift**-click the upper storey's north window: two windows are selected.
3. Press **Make twins**. The window selected later takes the shape and type of the one selected first.

:::compu3d data-title="Types" data-height="700" data-tools="select twin" data-from="~/ogretici/olcu-degisir" data-scene="/sahneler/p-ev-1.en.json"
Make the ground floor's north window 0.8 m wide for itself alone and name it Small window; then make the upper storey's north window its twin.
```check
twins(Window "Small window") = 2
twins(Window "Window") = 4
length(Window "Small window") >= 0.8
length(Window "Small window") <= 0.9
count(Window) = 6
```
:::

**Make twins** is also how detached copies are joined again: if you split an object off its type by mistake, make it a twin of one of its old twins.

## What you learned

- A type is the sizes objects share; objects of one type are twins.
- A change made with "Just this" splits the object off into a type of its own.
- **Make twins** joins the selected objects to the type of the one selected first.
