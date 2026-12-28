---
lesson: 06-stairs-ramps-railings
kind: how-to
lang: en
title: "How to: stairs, landings, ramps, railings"
objectives: [1.6.a, 1.6.b, 1.6.c]
minutes: 10
tool: bim.compu.tr
---

# How to: stairs, landings, ramps, railings

Short recipes. Why it works this way is in 4-explanation.md, every parameter in 3-reference.md.

## Place a straight stair of the right length

**Stair** › click the bottom end › point the climbing direction › type the run (treads × tread depth) › Enter. The
treads are one fewer than the risers. If the line is too short the stair says **The drawn line is shorter than the
stair's run**; lengthen it in the **Shape** block (**End**).

## Choose how many risers

Select the stair › **Number of risers**. **Riser height** follows (height / risers). Above the type's **Highest
riser** you get a warning; then add risers or edit the type.

## Add a landing

Select the stair › **Landing after tread** = the tread after which the landing comes (0 = none). The run grows by the
stair's **Width**; lengthen the line to match.

## A stair that stops short of a level

**Top offset** negative, or another **Upper level**. **Height** and the risers follow.

## Place a ramp that is not too steep

**Ramp** › click the bottom end › type the length › Enter. Set **Upper level** and **Top offset** so the rise is
right (for a small rise: **Upper level** = the same level, **Top offset** = the rise). The length must be at least
rise × **Steepest slope (1/x)**.

## Put railings on a stair or a ramp

**Railing** › **On a stair** › the type › click the side you want (left or right half). One click, one side. The
railing follows its host when the host moves or changes.

## Draw a railing on a level

Show that level's plan › **Railing** › **Line** › click the points › Enter (or double-click).

## Change a drawn railing's path

Select it › **Shape**: change a point's x or y, **+** (**Add a point after this one**), **×** (**Remove the point**).
A railing on a stair has no path of its own: change the stair instead.

## Change every railing's height at once

Select one › **Edit type** › **Railing height** › **Apply**. All railings of that type change.

> **In BimApp this is called…** *Stair* with a *Straight* run; *Ramp* (sketch the run); *Place on Stair/Ramp*;
> *Sketch Path*; *Edit Path*; the type property *Railing Height*.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
