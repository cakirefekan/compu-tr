---
lesson: 09-views
kind: explanation
lang: en
title: "Why one model has many views"
objectives: [K10.a, K10.b, K10.c, K10.d, K10.e, K10.f, K10.g, K10.h]
terms: [floor-plan, ceiling-plan, section, elevation, callout, drafting-view, view-3d, camera, section-box, crop-region, duplicate-view]
minutes: 10
tool: bim.compu.tr
---

# Why one model has many views

## Drawings are questions put to the model

On a drawing board, a plan, a section and an elevation are separate drawings, and keeping them in step is your job.
In a model they are answers to questions: "what is cut 1.2 m above this floor?", "what is seen across this line, up
to that depth?", "what does this wall look like from outside?". The answer is computed from the one model each time.
Move a wall and every view that sees it changes. That is the main reason to model instead of drawing.

## What belongs to the view, what belongs to the model

A view stores how to look: where (a level, a line, a camera), how far (a range, a depth, a crop), at what scale, in
what style. It does not store the walls. This is why a view can be deleted without losing anything of the building,
and why two plans of one level can show the same walls differently. Notes are the exception: a tag or a dimension
belongs to the view it was drawn in, because it is part of that drawing, not of the building.

## Plans look down, ceiling plans look up

A floor plan is cut at a height and looks down: you see the floor and what stands on it. A ceiling plan is cut at
about the same height and looks up: you see the ceilings and what hangs from them. Drawing it in the
plan's layout, rather than as a mirror image, keeps it easy to read against the plan.

## Sections cut, elevations do not

A section passes a plane through the building and shows what the plane cuts, heavy, and what lies beyond it, light,
up to a depth you choose. An elevation stands outside and looks: nothing is cut. Both are vertical drawings, so levels
and grids are drawn across them, which is where heights are checked.

## Callouts, drafting views and the scale of thought

A callout is the same model looked at closer, at a scale where layers and joints matter; it lives inside its parent,
so it goes when the parent goes. Some details are not worth modelling: a standard flashing, a typical joint.
A drafting view holds those as lines only, and a reference callout points to it from where it applies.

## Crop and duplicates: one drawing, several sheets

A big plan does not fit one sheet. Cropping limits what a view draws; dependent views split one plan into parts that
keep the same settings and notes, so changing the scale once changes every part. That is what they are for:
a large floor plate is cropped into smaller parts, each placed on its own sheet. One dependent cannot be split again: the parts all hang from one primary, so there is one
place where the shared settings live. A plain duplicate starts a new
drawing from the same settings; a duplicate with annotation starts one with the same notes. After that they go their
own ways.
