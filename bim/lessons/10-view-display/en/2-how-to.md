---
lesson: 10-view-display
kind: how-to
lang: en
title: "How to: set a view's display, hide things in it, use templates, underlays and the view range"
objectives: [K11.a, K11.b, K11.c]
terms: [view-scale, detail-level, visual-style, visibility, temporary-hide, halftone, view-template, underlay, view-range, cut-plane]
minutes: 10
tool: bim.compu.tr
---

# How to: set a view's display, hide things in it, use templates, underlays and the view range

Recipes for the tool. Why: 4-explanation.md. Every property:
3-reference.md.

## Change a view's scale, detail level or style

Nothing selected › Properties › **Scale**, **Detail level**; **Drawing style** under **All view settings…**. The view chip (the drawing's top left) has
the same three.

## Hide a category in one view

**Visibility and lines…** › the category's row › clear **Visible**.

## Draw one element differently in one view

Select it › **In this view** › **Hide**, **Halftone** or **Graphics…**.

## Look at one category alone for a moment

Select an element of it › **Temporary hide/isolate** › **Isolate category** … › **Reset temporary state** when done.

## Find what is hidden

**Show hidden** › select a hidden element › **Unhide** › **Show hidden** off.

## Give several views the same settings, and keep them the same

Make the settings in one view › Project panel menu › **Make a template from this view** › **Templates…** › clear **Include** on
what the template must not set › in each view: **View template** › **Assign**. To copy the values once without a link:
**View template** › **Apply once**.

## Change a greyed property just for now

**Temporary properties** on › change it › **Temporary properties** off to go back.

## See the floor below while drawing

Plan › **Underlay** › **Base**: the level below; **Orientation** **looking down** (or **looking up** for what is above).

## Cut a plan at another height

Plan › **View range** › **Cut plane** (and **Top**, **Bottom**, **View depth**), each a level and an offset.
