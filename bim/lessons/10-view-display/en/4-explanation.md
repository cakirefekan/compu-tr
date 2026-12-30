---
lesson: 10-view-display
kind: explanation
lang: en
title: "Why views have their own display, and why templates"
objectives: [K11.a, K11.b, K11.c]
terms: [view-scale, detail-level, visual-style, visibility, temporary-hide, halftone, view-template, underlay, view-range, cut-plane]
minutes: 10
tool: bim.compu.tr
---

# Why views have their own display, and why templates

## The same wall, drawn for different readers

A 1:200 site plan, a 1:50 room plan and a 1:20 detail show the same wall, but no reader wants it drawn the same way in
all three. At 1:200 its layers would be a grey smear, so a coarse view draws it as one filled outline; at 1:20 the
layers are the point. Scale, detail level and style are therefore properties of the view, not of the wall
. The model stays one; the drawing adapts.

## Hiding without deleting

A furniture layout and a structural plan of the same floor differ mostly in what they leave out. Hiding a category in
a view, or drawing one element pale or red there, changes the drawing and nothing else. When an element
is hidden on purpose, a later reader may look for it; reveal shows hidden things in colour so that you can find them
.

## Temporary states are for looking

Isolating the walls for a minute to check their joins is a question, not a drawing. That is why temporary hide and
isolate are not saved and do not print: a drawing should not depend on what someone was looking at last.

## Templates: one decision, many views

An office decides once how a 1:50 plan looks: which categories, which weights, which detail level. Typing that into
every view would be slow and would drift. A template holds the decision. Applying it copies the values once; assigning
it links the view, so a later change to the template reaches every linked view and the controlled properties are
greyed in the view. Include says which properties the template decides and which it leaves to each view
: a template for 1:50 plans may set the scale and leave the view range to each level.

## The underlay: drawing in relation to another floor

Upper floors are drawn over lower ones: walls stack, shafts line up. An underlay shows the level below pale under the
plan you are drawing in, and goes away when the drawing is done.

## The view range: what "a plan" means

A plan is not a photograph from above; it is a cut. The view range says where the cut is, how far up the view looks
for things that hang down, and how far down it looks for things below. The exceptions, low walls not
cut, floors and stairs seen a little below the range, are the conventions of drawn plans, written as rules.
