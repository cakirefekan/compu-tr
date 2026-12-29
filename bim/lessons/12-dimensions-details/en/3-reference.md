---
lesson: 12-dimensions-details
kind: reference
lang: en
title: "Reference: dimension kinds, constraints, dimension types, witness lines, detail items"
objectives: [3.3.a, 3.3.b, 3.3.c, 3.3.d, 3.5]
minutes: 10
tool: bim.compu.tr
---

# Reference: dimension kinds, constraints, dimension types, witness lines, detail items

Names in the tool are the spec's (bim/docs/p2a-spec.md §2.3, §5.3, §5.4); the last column is the BimApp 2026 help's
(sources.md A221–A249).

## Dimension kinds

| Kind | References | Value | In BimApp |
|---|---|---|---|
| aligned | 2 or more parallel lines (wall centre, faces, core faces; grids; detail lines) or points | distance along their normal, per segment | *Aligned* (A223) |
| linear | 2 or more points | horizontal or vertical distance of the view | *Linear* (A224) |
| angular | 2 lines through a common point | degrees | *Angular* (A225) |
| radial | 1 arc or circle | radius | *Radial* (A226) |
| diameter | 1 arc or circle | diameter, with Ø | *Diameter* (A227) |

Arc length dimensions: not in the tool (BimApp has them, A221).

## Constraints

| | Made by | Kept when | Removed by |
|---|---|---|---|
| lock | the lock under one segment | a referenced element moves: the other moves with it | clicking the lock; deleting the dimension (asks) |
| EQ | the EQ sign of a string of 3 or more | any reference moves: the inner ones are spaced evenly between the first and the last | clicking EQ (slashed); deleting the dimension (asks) |

A change that would move one element two different ways is refused and nothing changes (spec §5.3, our rule). In
BimApp, constraints are "non-view specific elements" (A234) and a conflict causes an error.

## Dimension type (system family "Dimension")

| Parameter | Values | In BimApp |
|---|---|---|
| tick | arrow, slash, dot | *Tick Mark* |
| weight | 1–8 | *Line Weight* |
| extension | mm on paper, beyond the tick | *Witness Line Extension* |
| textSize | mm on paper | *Text Size* |
| font | sans, serif, mono | *Text Font* |
| digits, unit | 0–3; project, m, cm, mm | *Units Format* |
| eqText | "EQ" | *Equality Text* |

## Witness lines

| Action | Tool | In BimApp |
|---|---|---|
| add a reference | **Witness lines** › **Add** | *Edit Witness Lines* (A238) |
| remove a reference | **Witness lines** › **Delete** | *Delete Witness Line* (A240) |
| another element | **Witness lines** › **Move**, or drag the circle in the middle of the witness line onto another reference | *Move Witness Line*; drag the control (A239) |
| centre or face of a wall | Tab on the witness line while moving it, or click its circle: centre → interior face → exterior face (**cycle** in the properties too) | left-click the control (A239) |
| the text's place | drag the square under a segment's text; **Reset dimension text position** in the properties; no leader is drawn | drag the handle below the text; *Reset Dimension Text Position* (A290) |

In BimApp (A239, a 2026 page): "Drag the witness line to the element to be referenced."; a left click on a wall's
witness line control "toggles the reference point among the centerline, the interior face, and the exterior face".
Dimension text (A290): with the blue handle below the text, "drag the text to a new location."; to put it back, "Click Reset Dimension Text Position."

## Detail items (all belong to one view)

| Item | Type parameters | Instance | In BimApp |
|---|---|---|---|
| Detail line | weight, dash, colour (types Thin, Medium, Wide, Dashed) | a line, an arc or a circle | *Detail Line* (A242) |
| Filled region | pattern (solid, diagonal, cross, dots, none), masking, weight, colour | closed loops; area (read-only) | *Filled Region* (A243, A244) |
| Masking region | (one type: no pattern, masking) | closed loops | *Masking Region* (A245) |
| Detail component | width, depth (cm: model size) | a point and rotation, or two points | *Detail Component* (A246, A247) |
| Insulation | | path, width (cm), bulge (1/x) | *Insulation* (A248) |

Detail items scale with the model; text and dimension figures keep their size on paper.
