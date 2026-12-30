---
lesson: 06-stairs-ramps-railings
kind: reference
lang: en
title: "Reference: stair, ramp and railing parameters and rules"
objectives: [K06.a, K06.b, K06.c]
terms: [stair, stair-run, landing, riser, tread, ramp, railing, sketch]
minutes: 10
tool: bim.compu.tr
---

# Reference: stair, ramp and railing parameters and rules

(T) type, (I) instance, (RO) read-only. Lengths in cm.

## Straight stair

| Parameter | Scope | Default | Meaning |
|---|---|---|---|
| Bottom level, Base offset | I | the plan's level, 0 | where it starts |
| Upper level, Top offset | I | the level above, 0 | where it arrives |
| Height | I, RO | | top − bottom |
| Number of risers | I | from the height | how many risers |
| Riser height | I, RO | | height / number of risers |
| Tread depth | I | 28 | each tread, along the run |
| Width | I | 120 | across the run |
| Landing after tread | I | 0 | a landing after this tread; 0 = none |
| Highest riser | T | 18 | a warning above it |
| Shallowest tread | T | 28 | a warning below it |
| Material | T | Concrete | |

Rules: number of risers by default = the smallest whole number with height / risers ≤ highest riser; treads = risers
− 1; run = treads × tread depth (+ width when there is a landing). The drawn line gives the direction; shorter than
the run: a warning.

Warnings: **The risers are higher than the highest allowed**, **The treads are shallower than allowed**, **The drawn
line is shorter than the stair's run**, **The stair has no height**.

## Straight ramp

| Parameter | Scope | Default | Meaning |
|---|---|---|---|
| Bottom level, Base offset | I | the plan's level, 0 | |
| Upper level, Top offset | I | the level above, 0 | |
| Width | I | 120 | |
| Slope | I, RO | | rise / length |
| Length | I, RO | | the run's length (the drawn line, or start edge to far edge when sketched by its boundary) |
| Steepest slope (1/x) | T | 12 | the slope may not exceed 1/x |
| Most rise without a landing | T | 75 | a warning above it |
| Thickness | T | 15 | the plate under the walking surface |
| Material | T | Concrete | |

Messages: **The ramp is steeper than allowed: {slope} > {max}** (an error), **A landing is needed for this rise** (a
warning), **The ramp has no height**. A ramp is sketched as a run (two clicks) or by its boundary (the start edge's two corners, then the far edge: a straight rectangle). Ramp landings are not built in this tool.

## Railing

| Parameter | Scope | Default | Meaning |
|---|---|---|---|
| Level, Offset | I | the plan's level, 0 | a drawn railing's level (a hosted one takes its host's) |
| Railing height | T | 100 | top of the rail above the walking line |
| Post spacing | T | 12 | posts along the path |
| Rail size | T | 5 | the rail's square section |
| Material | T | Steel | |

| Kind | Made with | Its path | When the host changes |
|---|---|---|---|
| on a stair or ramp | **On a stair**, a click on one side | the host's side, 5 cm in, following its slope | follows; deleted with the host |
| drawn | **Line**, points on a level | its own points, edited in **Shape** | — |

## In IFC

| Tool | IFC4 |
|---|---|
| stair | IfcStair (STRAIGHT_RUN_STAIR), Pset_StairCommon: NumberOfRiser, NumberOfTreads, RiserHeight, TreadLength |
| ramp | IfcRamp (STRAIGHT_RUN_RAMP), Pset_RampCommon |
| railing | IfcRailing (GUARDRAIL), Pset_RailingCommon: Height, Diameter |

IFC allows a stair either as one element or as an assembly of flights and landings (IfcRelAggregates); the checker
reads both.
