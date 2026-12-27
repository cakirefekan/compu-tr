---
title: From a floor to a volume
slug: floor-to-volume
summary: Draw a floor to size and pull it up to a storey's height.
time: 10 min
---
An architectural model often starts with a plan. In this tutorial you will draw a 6.25 m × 4.25 m floor and turn it into a volume 2.8 m high.

These sizes are those of one room all through the course: 6 m × 4 m on its wall axes, with 25 cm outer walls. Half a wall (12.5 cm) outside the axes makes the outside 6.25 m × 4.25 m. The tutorials after this one give the room walls, a door, windows, a second storey and a roof.

## Draw the floor

Choose the **Rectangle** tool (shortcut R). Click the first corner on the ground, then type `6.25x4.25` and press **Enter**.

:::compu3d data-title="Floor" data-tools="rect"
Draw a 6.25 m × 4.25 m floor on the ground with the Rectangle tool: click the first corner, type 6.25x4.25 and press Enter.
```json
{"unit":"m","objects":[]}
```
```check
count = 1
width(*) = 6.25
depth(*) = 4.25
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

- You give sizes by typing, not with the mouse: `6.25x4.25`, `2.8`.
- Pulling a face makes a closed volume. Why being closed matters: [Faces, edges and solids](~/aciklama/yuzler-ve-katilar).
