---
lesson: 08-modify-tools
kind: explanation
lang: en
title: "Why edit instead of drawing again?"
objectives: [1.8.b, 1.8.c, 1.8.d, 1.8.e, 1.8.f, 1.8.g, 1.8.h]
minutes: 10
tool: bim.compu.tr
---

# Why edit instead of drawing again?

## A model is drawn twice: roughly, then exactly

Few walls are right the first time. You draw them quickly, near where they go, and then make them exact: ends to
corners, lines on grids, copies at known distances. The modify tools are that second pass. They change positions
and lengths, never types: a wall that has been trimmed, aligned or split is still an `L08-WALL`. That is why they
are safe on many elements at once, and why the checker can measure the result.

## The line of a wall

Trim/extend, align and offset all work on a line: the wall's location line, a grid, a separation line. Trimming to a
corner is a question about two lines: where do they cross? The end on the side you keep moves to that point. This is
why the part you click matters (sources.md A101): two crossing walls make four arms, and the tool cannot guess which
two you want.

## Reference first

Align asks for the reference first and the moving element second (A102). The order is the meaning: the grid stays,
the wall moves. With a lock, the alignment becomes a rule of the model: when the grid moves later, the wall follows.
A lock is a constraint you can forget you made; use it where the design really ties two things together.

## A mirror image is not a copy

A copy keeps the turn of the original; a mirror image turns the other way. A column turned 30° becomes one turned
−30°; a door that opened to the left opens to the right. On a symmetrical plan this is exactly what you want; on a
plan that only looks symmetrical it is not, and a copy is the right tool.

## Split, gap, and the size of things

A split makes two elements out of one, each with its own values: one half can get another height, another type, a
door. A split with a gap leaves a joint: a movement joint, a gap for a panel. The gap is a size you decide, not what
is left over.

## Arrays: a rule, not many clicks

Five columns 3 m apart are one decision: "five, every 3 m". An array records that decision once. "Second member"
means the step is fixed and the span follows from the count; "last member" means the span is fixed and the step
follows. Count the members after you make the array: whether the original counts is a rule each program states for
itself (this tool counts it; BimApp page says "total number of copies", A107).

## Scale is rare in buildings

Buildings have sizes that come from people, materials and rules, so scaling a wall is uncommon: you scale a line
drawing you received at the wrong size, or a sketch. The tool lets you scale walls and lines only, and keeps wall
thicknesses, because a 20 cm wall does not become a 40 cm wall when its length doubles.

## Pins and paste aligned: protecting and reusing

A pin protects what others rely on: grids, a survey line, a wall from the existing building. Paste aligned reuses
what repeats between floors: the same walls, at the same plan position, on the level above (A112). Both keep the
model consistent without you measuring anything again.
