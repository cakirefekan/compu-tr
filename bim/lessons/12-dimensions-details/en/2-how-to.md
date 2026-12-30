---
lesson: 12-dimensions-details
kind: how-to
lang: en
title: "How to: dimensions, locks and EQ, dimension types, witness lines, detail items"
objectives: [K15.a, K15.b, K15.c, K15.d, K17]
terms: [dimension, dimension-type, witness-line, equality, dimension-lock, detail-line, filled-region, masking-region, detail-component, insulation]
minutes: 10
tool: bim.compu.tr
---

# How to: dimensions, locks and EQ, dimension types, witness lines, detail items

Short recipes; why in 4-explanation.md, every parameter in 3-reference.md. The tools are in the annotation
group of every 2D view.

## Dimension between walls

**Dimension ▸ aligned** › click each wall (Tab to choose centre line, face or core face) › click where the line goes. More
than two walls make one string with a segment per gap.

## Dimension along the view's horizontal or vertical

**Dimension ▸ linear** › two references › place. It measures along the horizontal or the vertical, whichever its
references are across.

## Dimension an angle, a radius, a diameter

**Dimension ▸ angular** › two lines that are not parallel › click where the arc goes. **Dimension ▸ radial** or **diameter** › click
an arc or a circle (detail lines in the circle or arc mode, or a round column) › place.

## Move an element by typing a distance

Select the dimension › its properties › the segment's value: choose which of its two elements moves › type › Enter.
That element moves; a locked segment cannot be typed over.

## Keep a distance

Select the dimension › its properties › tick **lock** on the segment. Clear it to unlock.

## Make the gaps of a string equal

Select a string of three or more references › tick **Equal spacing (EQ)**. Clear it to remove the equality.

## Delete a dimension that holds a lock or EQ

Select › Delete › the tool asks › **OK** removes the dimension and its constraint; **Cancel** keeps both.

## Change how dimensions look

Select one › **Edit type…** › **Duplicate** › change **Tick mark**, **Line weight**, **Witness line extension (mm)**,
**Text size (mm)**, **Text font**, **Decimal places**, **Units** › **Apply** › give the type to other dimensions in **Type**.

## Change a dimension's references

Select it › **Witness lines ▸ add** (click a new element), **Witness lines ▸ delete** (click a witness line) or
**Witness lines ▸ move** (click a witness line, then another element). Tab, before that click, chooses a wall's centre
or one of its faces.

## Draw a detail

In a drafting view (or any 2D view): **Detail line** (a line style type), **Filled region** (a closed loop; a pattern
type), **Masking region** (a closed loop that hides what is under it), **Detail component** (a loaded 2D family; point
or line based), **Insulation** (two points, **Width** and **Bulge 1/x** in the tool options).
