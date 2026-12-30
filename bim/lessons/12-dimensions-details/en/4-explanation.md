---
lesson: 12-dimensions-details
kind: explanation
lang: en
title: "Why a dimension can be a rule, and why a detail is drawn rather than modelled"
objectives: [K15.a, K15.b, K15.d, K17]
terms: [dimension, dimension-type, witness-line, equality, dimension-lock, detail-line, filled-region, masking-region, detail-component, insulation]
minutes: 10
tool: bim.compu.tr
---

# Why a dimension can be a rule, and why a detail is drawn rather than modelled

## A dimension reads the model

On paper a dimension is a number someone wrote. In a model it is a measurement between references: a wall's centre
line, one of its faces, a grid, a point. Change the model and the number changes, because it is read, not written.
That is also why it belongs to a view: the same two walls can be dimensioned in a plan at 1:100 and again in a detail
at 1:20, with different references and figures of a different size: dimensions are view-specific.

Which reference you pick matters. A builder setting out walls wants centre lines or core faces; a joiner fitting a
door wants finished faces. The witness lines are those choices made visible, and editing them (adding one, deleting
one, moving one to another face) is changing what the dimension measures.

## When a measurement becomes a rule

Some distances are decisions: a door 100 cm from a corner so that a wheelchair can turn, a row of columns at equal
spacing. Writing them in a note does not keep them; the next move of a wall breaks them silently. A locked dimension or
an equality string makes the model keep them. They are called constraints: they put a design intent into the model,
and they hold even outside the view where they were made.

Two consequences follow.

- **A typed value has to move something.** When you type a new distance, the tool has to know which end moves.
  In the tool you choose it next to the value, in the dimension's properties (by default its second reference).
- **Rules can disagree.** A wall locked to two others that are moved apart cannot satisfy both. The tool refuses the change and leaves the model as it was (bim/docs/p2a-spec.md §5.3).

An equality is a rule about the whole string, not about one gap. When an end wall is moved, the other end stays
and the inner walls are spaced again, so the gaps stay equal but change; when an inner wall is moved, the whole
string moves with it. When EQ is first turned on, the tool keeps the first and the last
reference and spaces the inner ones between them, so the overall length you set stays.

A model full of locks is hard to change: avoid over-constraining it. Lock what is a decision; dimension the rest.

## Why a deleted dimension asks

If deleting a locked dimension left its constraint behind, the rule would stay in the model with nothing to show it. A rule
you cannot see is a rule you will break by surprise, so the tool keeps the two together: deleting the dimension asks,
and removes the constraint with it if you agree.

## Why details are drawn

A model holds what the building is made of at the scale of the building. The joint between a window frame and a wall,
the lap of a vapour barrier, the bulge of mineral wool: these are too small or too many to model, and drawing them is
faster and clearer. So a detail is a drawing on top of, or instead of, the model: lines,
hatched regions, a masking region to hide what the model shows wrongly at that scale, 2D components, insulation.

They belong to their view, like dimensions. Unlike text, they are drawn at the model's size: a 10 cm batt of insulation
is 10 cm in the building, so it grows when the view's scale grows: details scale with the model, not with the
sheet. Text is read by an eye, so it keeps its size on paper.
