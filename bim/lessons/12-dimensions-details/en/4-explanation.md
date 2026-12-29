---
lesson: 12-dimensions-details
kind: explanation
lang: en
title: "Why a dimension can be a rule, and why a detail is drawn rather than modelled"
objectives: [3.3.a, 3.3.b, 3.3.d, 3.5]
minutes: 10
tool: bim.compu.tr
---

# Why a dimension can be a rule, and why a detail is drawn rather than modelled

## A dimension reads the model

On paper a dimension is a number someone wrote. In a model it is a measurement between references: a wall's centre
line, one of its faces, a grid, a point. Change the model and the number changes, because it is read, not written.
That is also why it belongs to a view: the same two walls can be dimensioned in a plan at 1:100 and again in a detail
at 1:20, with different references and figures of a different size (sources.md A221: dimensions "are view-specific").

Which reference you pick matters. A builder setting out walls wants centre lines or core faces; a joiner fitting a
door wants finished faces. The witness lines are those choices made visible, and editing them (adding one, deleting
one, moving one to another face) is changing what the dimension measures.

## When a measurement becomes a rule

Some distances are decisions: a door 100 cm from a corner so that a wheelchair can turn, a row of columns at equal
spacing. Writing them in a note does not keep them; the next move of a wall breaks them silently. A locked dimension or
an equality string makes the model keep them: Vendor calls them constraints, which "build intelligence into the
model" (A251) and which stay even outside the view where they were made (A234: "non-view specific elements").

Two consequences follow.

- **A typed value has to move something.** When you type a new distance, the program has to decide which end moves.
  BimApp answer is the element you selected (A228), and so is the tool's.
- **Rules can disagree.** A wall locked to two others that are moved apart cannot satisfy both. BimApp treats such
  conflicts as errors to resolve (A234); the tool refuses the change and leaves the model as it was (our rule,
  bim/docs/p2a-spec.md §5.3).

An equality is a rule about the whole string, not about one gap: when one of the walls is moved,
"all walls move together at a fixed distance." (A291). BimApp lets one reference stay put while the others move: "The
element that is anchored remains stationary while you move other elements" (A292). Which references
move at the moment EQ is first turned on is not said on these pages, which is why the mirror task locks the overall
dimension first.

A model full of locks is hard to change, which is why Vendor page on removing constraints opens with "Avoid
over-constraining a model" (A233). Lock what is a decision; dimension the rest.

## Why a deleted dimension asks

In BimApp, deleting a locked dimension does not delete its constraint unless you choose *Unconstrain* (A233). A rule
you cannot see is a rule you will break by surprise, so the tool keeps the two together: deleting the dimension asks,
and removes the constraint with it if you agree.

## Why details are drawn

A model holds what the building is made of at the scale of the building. The joint between a window frame and a wall,
the lap of a vapour barrier, the bulge of mineral wool: these are too small or too many to model, and drawing them is
faster and clearer (A250: detail elements show "items typically too small or too numerous to model"; A246: detail components are
"line-based 2D elements"). So a detail is a drawing on top of, or instead of, the model: lines,
hatched regions, a masking region to hide what the model shows wrongly at that scale, 2D components, insulation.

They belong to their view, like dimensions. Unlike text, they are drawn at the model's size: a 10 cm batt of insulation
is 10 cm in the building, so it grows when the view's scale grows (A246: "They scale with the model, rather than the
sheet."). Text is read by an eye, so it keeps its size on paper.
