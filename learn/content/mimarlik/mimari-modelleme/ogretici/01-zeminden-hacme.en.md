---
title: From a floor to a volume
slug: floor-to-volume
summary: Draw a floor to size and pull it up to a storey's height.
time: 10 min
---
An architectural model often starts with a plan. In this tutorial you will draw a 5 m × 4 m floor and turn it into a volume 2.8 m high.

## Draw the floor

Choose the **Rectangle** tool (shortcut R). Click the first corner on the ground, then type `5x4` and press **Enter**.

:::compu3d data-title="Floor" data-tools="rect"
Draw a 5 m × 4 m floor on the ground with the Rectangle tool: click the first corner, type 5x4 and press Enter.
```json
{"unit":"m","objects":[]}
```
```check
count = 1
width(*) = 5
depth(*) = 4
faces(*) = 1
```
:::

While you draw, the **Value** box under the view shows the sizes. Every number you type is in metres in this scene; you can also type the unit: `450 cm`.

## Pull it into a volume

Now pull the same floor up with the **Push/pull** tool (P). Click the floor, type `2.8` and press **Enter**.

:::compu3d data-title="Volume" data-tools="pushpull" data-from="previous" data-scene="/sahneler/hacim.en.json"
Pull the floor 2.8 m up with Push/pull: click the floor, type 2.8 and press Enter.
```check
height(*) = 2.8
faces(*) = 6
closed(*) = yes
```
:::

When a face standing on its own is pulled, its bottom closes too: the result is a closed solid of six faces. Architects call it a **mass**: a volume that has only its sizes, no walls or floors yet.

## What you learned

- You give sizes by typing, not with the mouse: `5x4`, `2.8`.
- Pulling a face makes a closed volume. Why being closed matters: [Faces, edges and solids](~/aciklama/yuzler-ve-katilar).
