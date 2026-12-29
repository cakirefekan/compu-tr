---
lesson: 06-stairs-ramps-railings
kind: reference
lang: en
title: "Reference: stair, ramp and railing parameters and rules"
objectives: [1.6.a, 1.6.b, 1.6.c]
minutes: 10
tool: bim.compu.tr
---

# Reference: stair, ramp and railing parameters and rules

(T) type, (I) instance, (RO) read-only. Lengths in cm. The last column is the name in the BimApp 2026 help (sources.md
A43–A52); empty where it was not verified.

## Straight stair

| Parameter | Scope | Default | Meaning | In BimApp |
|---|---|---|---|---|
| Bottom level, Base offset | I | the plan's level, 0 | where it starts | Base Level, Base Offset |
| Upper level, Top offset | I | the level above, 0 | where it arrives | Top Level, Top Offset |
| Height | I, RO | | top − bottom | (Desired Stair Height, only when unconnected) |
| Number of risers | I | from the height | how many risers | Desired Number of Risers |
| Riser height | I, RO | | height / number of risers | Actual Riser Height |
| Tread depth | I | 28 | each tread, along the run | Actual Tread Depth |
| Width | I | 120 | across the run | (Actual Run Width, on the Options Bar while drawing) |
| Landing after tread | I | 0 | a landing after this tread; 0 = none | (a landing component) |
| Highest riser | T | 18 | a warning above it | Maximum Riser Height |
| Shallowest tread | T | 28 | a warning below it | Minimum Tread Depth |
| Material | T | Concrete | | |

Rules: number of risers by default = the smallest whole number with height / risers ≤ highest riser; treads = risers
− 1; run = treads × tread depth (+ width when there is a landing). The drawn line gives the direction; shorter than
the run: a warning.

Warnings: **The risers are higher than the highest allowed**, **The treads are shallower than allowed**, **The drawn
line is shorter than the stair's run**, **The stair has no height**.

## Straight ramp

| Parameter | Scope | Default | Meaning | In BimApp |
|---|---|---|---|---|
| Bottom level, Base offset | I | the plan's level, 0 | | Base Level, Base Offset |
| Upper level, Top offset | I | the level above, 0 | | Top Level, Top Offset |
| Width | I | 120 | | Width |
| Slope | I, RO | | rise / length | |
| Length | I, RO | | the run's length (the drawn line, or start edge to far edge when sketched by its boundary) | |
| Steepest slope (1/x) | T | 12 | the slope may not exceed 1/x | Ramp Max Slope (1/x) |
| Most rise without a landing | T | 75 | a warning above it | Maximum Incline Length |
| Thickness | T | 15 | the plate under the walking surface | Thickness |
| Material | T | Concrete | | (Ramp Material) |

Messages: **The ramp is steeper than allowed: {slope} > {max}** (an error), **A landing is needed for this rise** (a
warning), **The ramp has no height**. A ramp is sketched as a run (two clicks) or by its boundary (the start edge's two corners, then the far edge: a straight rectangle). Ramp landings are not built in this tool.

> **In BimApp this is called…** BimApp ramps can have landings: the *Run* tool makes "straight runs, straight runs
> with landings, and spiral ramps", and the type's *Maximum Incline Length* "the maximum amount of
> consecutive rise in a ramp before a landing is required." Here that limit only warns (**A landing is needed for this
> rise**). For more control, BimApp says to "sketch the run of the ramp using the Boundary and Riser tools"; its pages
> give no steps for them, so the lessons do not teach them. A stair landing between two runs is made with *Landing* ›
> *Pick Two Runs* in BimApp; in this tool it is **Landing after tread** on one run.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## Railing

| Parameter | Scope | Default | Meaning | In BimApp |
|---|---|---|---|---|
| Level, Offset | I | the plan's level, 0 | a drawn railing's level (a hosted one takes its host's) | |
| Railing height | T | 100 | top of the rail above the walking line | Railing Height |
| Post spacing | T | 12 | posts along the path | (Baluster Placement) |
| Rail size | T | 5 | the rail's square section | |
| Material | T | Steel | | |

| Kind | Made with | Its path | When the host changes |
|---|---|---|---|
| on a stair or ramp | **On a stair**, a click on one side | the host's side, 5 cm in, following its slope | follows; deleted with the host |
| drawn | **Line**, points on a level | its own points, edited in **Shape** | — |

## In IFC

| Tool | IFC4 (sources.md C) |
|---|---|
| stair | IfcStair (STRAIGHT_RUN_STAIR), Pset_StairCommon: NumberOfRiser, NumberOfTreads, RiserHeight, TreadLength |
| ramp | IfcRamp (STRAIGHT_RUN_RAMP), Pset_RampCommon |
| railing | IfcRailing (GUARDRAIL), Pset_RailingCommon: Height, Diameter |

IFC allows a stair either as one element or as an assembly of flights and landings (IfcRelAggregates); the checker
reads both.
