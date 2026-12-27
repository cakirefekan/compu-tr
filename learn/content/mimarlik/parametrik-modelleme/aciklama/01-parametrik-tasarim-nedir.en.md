---
title: What parametric design is
slug: what-parametric-design-is
summary: Modelling not the shape but the sizes that make it, and the relations between them.
---
When you model a wall as a free box, what you have is only a shape: eight corners, six faces. To make it 20 cm thicker you push its faces one by one. When you model the same wall as a sized object, what you have is a recipe: a wall along this path, 25 cm thick, 2.8 m high. The shape is made from the recipe; changing the thickness is changing a number in it.

Parametric design is built on that idea. The objects in the model are described by numbers, and some numbers depend on others. A window's opening depends on the window's size. A stair's riser depends on the storey height and the number of risers. The upper storey's level depends on the lower storey's level and height. When you change a number, what depends on it changes too.

## Relations remove repetition

In a parametric model you make a decision once. You change the width of six windows once, not six times: windows of one type share that size. When you raise the ground floor by 20 cm you do not lift every part of the upper storey: the storey carries what is in it. This saves time and prevents inconsistency; forgetting one window is not possible.

## But not everything depends on everything

A relation is a tie made by whoever made the model, or by the tool. In 3d.compu.tr, when you raise the ground floor, its walls grow because they reach up to the slab above; the upper storey's walls do not, because their storey has not changed. A stair's rise follows the storey height, and the tool adds risers if a riser would get too high, but the flight keeps its length; so when the storey rises, the tread can fall below its limit. If one half of parametric modelling is using relations, the other half is knowing which relations exist. The table [What follows what](~/basvuru/neyi-ne-izler) in this course's reference is for that.

## Types

In architectural software the commonest form of relation is the type: objects of one type share some sizes. Tools such as Revit separate this into type and instance parameters. In 3d.compu.tr too, a window's width belongs to its type, while a wall's height belongs to that wall. The details: [Type and instance](~/aciklama/tip-ve-ornek).

## Rules

A model is made not only of relations but of rules: a riser may be at most so high, a building's footprint may not exceed so much of its plot. Rules look at numbers; so a parametric model can check them again at every change. How it does that: [Rules report, they do not fix](~/aciklama/kurallar-raporlar).
