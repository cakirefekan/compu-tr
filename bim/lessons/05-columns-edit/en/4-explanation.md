---
lesson: 05-columns-edit
kind: explanation
lang: en
title: "Why load families? Why copy instead of drawing again?"
objectives: [2.4.a, 2.4.b, 1.5.c, 1.8.a]
minutes: 10
tool: bim.compu.tr
---

# Why load families? Why copy instead of drawing again?

## Two kinds of family, two kinds of decision

A wall is made on site: brick by brick, layer by layer, in place. A column of a given section, a door, a window, a
table are closer to products: someone has decided their shape once, and the project uses them. BIM programs keep that
difference. Walls, floors, roofs, levels and grids are **system families**: the program knows how to make them, every
project has them, and you only make new types. Doors, windows, columns and furniture are **loadable families**: their
shape is described outside the project, in a library, and a project takes in only those it needs. Vendor page
(sources.md A36) draws the same line: loadable families are "created in external RFA files", system families are
predefined.

Loading has a cost and a benefit. The project stays small and every column of the library type is the same; but a
family that is not loaded cannot be placed. That is why the column tool loads one for you when the project has none:
a small kindness, but the idea is the same.

The third kind, the **in-place family**, is a one-off element modelled for one project, with a family that has a
single type (A36). It is useful for the odd element and harmful as a habit: it does not repeat, so none of the
advantages of types apply. This tool leaves it out on purpose.

## The grid is the reason, the column is the consequence

A structural grid is a decision about spans: here 5 m one way and 6 m the other. Columns stand on the crossings
because the grid says where the loads go down. That is why the tool snaps to crossings, why the IFC column entity is
described as "often is aligned with a structural grid intersection" (sources.md C27), and why the mirror task checks the
distances between columns, not their absolute coordinates: a model moved somewhere else on the site is still right.

In BimApp a column can follow its grid when the grid moves (*Moves With Grids*, A42), and so can the tool's (**Moves
with grids**, on by default): the grid is the decision, the column follows it. Turn it off for a column that must
stay where it is when the grid is corrected.

## Copy carries the decision with it

Placing six columns one by one is six chances to pick the wrong type or the wrong level. Copying one column carries
everything that column already knows: its type, its levels, its offsets, whether it bounds rooms. Only the position
changes. A typed distance makes the copy as exact as the grid, which a click near the crossing may not be.

The same goes for move and rotate: they change where an element is, never what it is. Rotate also changes a column's
**Rotation**, which is part of where it is. A tool that changed the type or a level while moving would be a surprise,
and BIM work is mostly about avoiding surprises.

## Undo is part of the method

The lesson moves a column off the grid and then undoes it. That is not a trick: in BIM you try a change, look at what
else changed (here: nothing but that column), and keep or undo it. The history keeps a hundred steps; using it is
cheaper than repairing by hand.
