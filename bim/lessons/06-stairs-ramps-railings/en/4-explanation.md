---
lesson: 06-stairs-ramps-railings
kind: explanation
lang: en
title: "Why a stair is set by levels, and why a railing has a host"
objectives: [1.6.a, 1.6.b, 1.6.c]
minutes: 10
tool: bim.compu.tr
---

# Why a stair is set by levels, and why a railing has a host

## The height is given, the steps follow

A stair has one job: to join two floors. So the first thing it knows is not its shape but the two levels, and from
them its height. Everything else is worked out: how many risers are needed so that none is too high, how many treads
that makes, how long the run is. Vendor page says the same of its *Desired Number of Risers*: it "is calculated
based on the height between levels" (sources.md A45).

That order matters when the building changes. Raise Level 1 by 20 cm and the stair still reaches it: if you have
not typed a number of risers, it takes one more and the run gets longer; if you have, a warning says the risers are
now too high. Either way you are told, and a warning also says when the drawn line is now too short. A stair drawn as
a fixed shape would quietly stop short of the floor.

The type holds the rules (the highest riser, the shallowest tread); the instance holds the situation (which levels,
how wide, how deep the treads). It is lesson 01's idea again: a decision made once, a situation per element.

## Treads are one fewer than risers

The floor you arrive on is the last step. 17 risers climb 300 cm; between them are 16 treads; 16 × 28 cm is the run.
The same count holds in IFC's stair property set (NumberOfRiser, NumberOfTreads; sources.md C31).

## A landing is a long tread

A landing interrupts the run where people need a rest or a turn. In this straight stair it is a tread as long as the
stair is wide, so the run grows by the width. BimApp makes landings between runs the same way by default: "The default
landing depth is the same as the run width" (A44).

## A ramp is a slope, and the slope is a rule

A ramp has no steps to count; it has a slope: rise over length. The type says how steep it may be (here 1/12), and
how much it may rise before a landing is needed. The tool refuses a ramp that is too steep as an error, not a
warning, because a ramp that is too steep is not a ramp anyone can use. In the tutorial the ramp was first set by the
level above (300 cm in 6 m, 1/2): the fix was not a longer ramp but the right top, Level 0 + 50 cm. Vendor gives the
same advice for its own default top level (A47).

## A railing belongs to something

A railing on a stair is there because of the stair: it follows its side and its slope. If the stair is moved,
lengthened or given a landing, the railing should come along, and if the stair is deleted, the railing has no reason
to stay. That is why it has a host and no path of its own. A railing drawn on a level, around an opening or along a
balcony, belongs to nothing but the level, so it has its own points, edited one by one.

Choosing between them is a modelling decision: if the railing's reason to exist is an element, host it on that
element.

## In IFC

IFC describes a stair either as one element or as an assembly of flights and landings joined by IfcRelAggregates;
railings belonging to the stair may be in that assembly too (C28). This tool writes one IfcStair with its body; other
programs may write the assembly. The checker reads both, which is why it counts railings by type rather than by where
they sit in the file.
