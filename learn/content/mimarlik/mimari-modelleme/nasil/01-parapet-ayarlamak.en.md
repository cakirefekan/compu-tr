---
title: Setting a window's sill
slug: window-sill
summary: Changing how high a window's bottom edge is above the floor (its sill height).
---
This recipe shows how to change the sill height of a window placed in a wall. If you don't know how to place a window, see the [Placing windows and doors](~/ogretici/pencere-ve-kapi) tutorial first.

1. Select the window (in the scene or in the outline).
2. In the panel on the right, under **Sizes**, type the new value in **Sill height** and press **Enter**.
3. The window slides up or down in the wall; its opening is cut again with it.

Copies of the same window change together. To change only one, choose **Just this one** when the panel asks.

Try it:

:::compu3d data-title="Sill" data-tools="library select" data-scene="/sahneler/ev-duvarlar.en.json"
Put a window in the South Wall and make its sill height 1.1 m.
```check
count(Window, host = "South Wall") = 1
sill(Window) = 1.1
```
:::

Kitchen and bathroom windows often have higher sills, to stay above a worktop or a shower. Common values: [Common architectural sizes](~/basvuru/yaygin-olculer#acikliklar).
