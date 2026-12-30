---
lesson: 12-dimensions-details
kind: reference
lang: en
title: "Reference: dimension kinds, constraints, dimension types, witness lines, detail items"
objectives: [K15.a, K15.b, K15.c, K15.d, K17]
terms: [dimension, dimension-type, witness-line, equality, dimension-lock, detail-line, filled-region, masking-region, detail-component, insulation]
minutes: 10
tool: bim.compu.tr
---

# Reference: dimension kinds, constraints, dimension types, witness lines, detail items

Names in the tool are the spec's (bim/docs/p2a-spec.md §2.3, §5.3, §5.4).

## Dimension kinds

| Kind | References | Value |
|---|---|---|
| aligned | 2 or more parallel lines (wall centre, faces, core faces; grids; detail lines) or points | distance along their normal, per segment |
| linear | 2 or more points | horizontal or vertical distance of the view |
| angular | 2 lines through a common point | degrees |
| radial | 1 arc or circle | radius |
| diameter | 1 arc or circle | diameter, with Ø |

Arc length dimensions: not in the tool.

## Constraints

| | Made by | Kept when | Removed by |
|---|---|---|---|
| lock | the lock under one segment | a referenced element moves: the other moves with it | clicking the lock; deleting the dimension (asks) |
| EQ | the EQ sign of a string of 3 or more | any reference moves: the inner ones are spaced evenly between the first and the last | clicking EQ (slashed); deleting the dimension (asks) |

A change that would move one element two different ways is refused and nothing changes (spec §5.3).
Constraints are not view-specific: a lock made in one view holds in every view.

## Dimension type (system family "Dimension")

| Parameter | Values |
|---|---|
| tick | arrow, slash, dot |
| weight | 1–8 |
| extension | mm on paper, beyond the tick |
| textSize | mm on paper |
| font | sans, serif, mono |
| digits, unit | 0–3; project, m, cm, mm |
| eqText | "EQ" |

## Witness lines

| Action | Tool |
|---|---|
| add a reference | **Witness lines** › **Add** |
| remove a reference | **Witness lines** › **Delete** |
| another element | **Witness lines** › **Move**, or drag the circle in the middle of the witness line onto another reference |
| centre or face of a wall | Tab on the witness line while moving it, or click its circle: centre → interior face → exterior face (**cycle** in the properties too) |
| the text's place | drag the square under a segment's text; **Reset dimension text position** in the properties; no leader is drawn |


## Detail items (all belong to one view)

| Item | The type's values | Instance |
|---|---|---|
| Detail line | weight, dash, colour (types Thin, Medium, Wide, Dashed) | a line, an arc or a circle |
| Filled region | pattern (solid, diagonal, cross, dots, none), masking, weight, colour | closed loops; area (read-only) |
| Masking region | (one type: no pattern, masking) | closed loops |
| Detail component | width, depth (cm: model size) | a point and rotation, or two points |
| Insulation | | path, width (cm), bulge (1/x) |

Detail items scale with the model; text and dimension figures keep their size on paper.
