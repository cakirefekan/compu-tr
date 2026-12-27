---
title: A typical floor and a roof
slug: typical-floor-and-roof
summary: Copy the ground floor on top to make the second storey, and put a roof on the upper floor.
time: 15 min
---
In this tutorial you will make the one-storey house two storeys high and put a gable roof on it. Storeys that are identical are called **typical floors**; in the tool, copying a storey on top makes a typical floor.

## Copy the storey

Everything in the scene is inside the **Ground floor**: the walls, the slab and the Living room. Click **Ground floor** in the outline. In the panel you see the storey's level (±0.00) and its floor-to-floor height (3 m). Press **Copy storey on top** at the bottom of the panel.

The new storey comes at level +3.00. What is in it are twins of what is on the ground floor: change a wall's thickness on one (All) and it changes on the other too.

## Put on the roof

In the outline, click the **Living room** inside the new upper storey, then press the **Roof** tool. The roof sits on top of the selected room. Its form (flat, shed, gable, hip), pitch and overhang change in the panel.

:::compu3d data-title="Typical floor" data-tools="roof select" data-scene="/sahneler/ev-katli.en.json"
Copy the Ground floor on top; then select the Living room on the upper storey and put a roof on it.
```check
count(Storey) = 2
count(Wall) = 8
count(Roof) = 1
height(*) >= 6.5
```
:::

> **Note:** if you put the roof on the ground floor's Living room it stays between the storeys and the task is not done. Undo with Ctrl+Z and select the upper storey's Living room.

## What you learned

- Storeys are containers with a level; everything in them belongs to that storey.
- Copying a storey on top makes a typical floor: the copies are twins and change together.
- A roof goes on a selected room, slab or closed ring of walls.

To place this house on a plot and work out how much floor area can be built, read the explanation [TAKS and KAKS](~/aciklama/taks-ve-kaks).
