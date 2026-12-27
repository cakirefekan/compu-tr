---
title: A typical floor and a roof
slug: typical-floor-and-roof
summary: Put the room in a storey and copy it on top, then put a roof on the upper floor.
time: 15 min
---
In this tutorial you will make your room with its windows and door two storeys high and put a roof on it. Storeys that are identical are called **typical floors**; in the tool, copying a storey on top makes a typical floor.

If you finished the previous tutorial, the scene starts with your house; if not, with the same room, without its windows and door.

## Add a storey

Nothing you have drawn so far is in a storey. Press **Add storey** in the **Outline** heading: everything there becomes the **Ground floor**, and an empty **Floor 1** comes on top of it. The tool also lays a slab for Floor 1 over the ground floor's walls.

## Copy the storey

Click **Ground floor** in the outline. In the panel you see the storey's level (±0.00) and its floor-to-floor height (3 m): your 2.8 m walls and the 20 cm slab over them. Press **Copy storey on top** at the bottom of the panel.

The copy fills the empty Floor 1. As two things in a scene cannot have the same name, the copied room is named **Living room 2**. What is in it are twins of what is on the ground floor: change a wall's thickness on one (All) and it changes on the other too.

## Put on the roof

In the outline, click **Living room 2** inside **Floor 1**, then press the **Roof** tool. The roof sits on top of the selected room. The tool first puts on a hip roof, 18° pitch with a 50 cm overhang; its form (flat, shed, gable, hip), pitch and overhang change in the panel.

:::compu3d data-title="Typical floor" data-height="700" data-tools="addstorey roof select" data-from="~/ogretici/pencere-ve-kapi" data-scene="/sahneler/ev-oda.en.json"
Make the room the Ground floor with Add storey; copy the Ground floor on top; then select Living room 2 on Floor 1 and put a roof on it.
```check
count(Storey) = 2
count(Wall) = 8
count(Wall, storey = "Floor 1") = 4
count(Roof) = 1
height(*) >= 6.5
```
:::

> **Note:** if you put the roof on the ground floor's Living room it stays between the storeys and the task is not done. Undo with Ctrl+Z and select Living room 2 on Floor 1.

## What you learned

- Storeys are containers with a level; everything in them belongs to that storey. When the first storey is added, everything there becomes the ground floor.
- Copying a storey on top makes a typical floor: the copies are twins and change together.
- A roof goes on a selected room, slab or closed ring of walls.

To place this house on a plot and work out how much floor area can be built, read the explanation [Site coverage and floor area ratio](~/aciklama/taks-ve-kaks).
