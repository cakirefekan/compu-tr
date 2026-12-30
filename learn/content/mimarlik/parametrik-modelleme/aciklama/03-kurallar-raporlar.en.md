---
title: Rules report, they do not fix
slug: rules-report
summary: The stair rule and zoning limits are checked at every change; fixing is left to the designer.
---
In a parametric model rules look at numbers, and the numbers are renewed at every change. So the tool can check a rule again after every change. In 3d.compu.tr rules behave in two ways: they refuse a value outright, or they accept it and show that it is beyond its limit. To keep a rule, the tool adjusts at most the object's own sizes (the flight's length when the number of risers changes, for example); it does not touch another object or a decision you have made.

## The stair rule

Every step of a stair is a riser (a height) and a tread (a depth). On a comfortable stair two risers plus one tread, **2R+G**, is close to a person's step. The tool checks three things for a stair and shows them in the panel with their limits: a riser at most 18 cm, a tread at least 27 cm, 2R+G between 60 and 64 cm.

One result of these limits is that the number of risers possible for a storey height is limited. For a 3 m storey the tool allows 17 to 21 risers; if you type 16 it refuses, because each riser would be 18.75 cm. That is an example of refusing.

When you later make the storey 3.2 m, the stair's rise follows the new height. With 17 risers each would be 18.8 cm, so the tool raises the number of risers to 18: that is the stair's own size. But it does not touch the flight's length; with the flight unchanged, each tread falls to 26.8 cm and the panel shows it below its limit of at least 27 cm. That is an example of reporting: the decision to change the storey height stands; lengthening the flight, which takes room on the plan, is a separate decision.

These limits are the values the tool uses. What applies in a project is the regulation in force where it is built; it may ask for different values for stairs inside a home and shared stairs.

## Zoning limits

The same approach is on the plot. When you draw a plot and enter its setbacks and its limits on footprint and total floor area, the tool works out at every change whether the building exceeds them, and says what does. These ideas are in the explanation [Site coverage and floor area ratio](/mimarlik/mimari-modelleme/aciklama/taks-ve-kaks).

## Why it does not fix

A rule can be kept in more than one way. To bring the tread back you can lengthen the flight, take the storey height back, or build the stair another way (L or U). Which is right depends on the rest of the plan: a longer flight may block a door. The tool leaves that decision to the designer; its job is to make sure you do not miss that the rule is broken.
