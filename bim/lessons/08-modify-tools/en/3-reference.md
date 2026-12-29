---
lesson: 08-modify-tools
kind: reference
lang: en
title: "Reference: the modify tools, their options and their rules"
objectives: [1.8.b, 1.8.c, 1.8.d, 1.8.e, 1.8.f, 1.8.g, 1.8.h]
minutes: 10
tool: bim.compu.tr
---

# Reference: the modify tools, their options and their rules

The tool's modify group (p2a-spec §6, §11). "Our rule" marks a choice of this tool that no BimApp page
makes. The last column is the BimApp 2026 help page (sources.md).

## Which elements each tool takes

Linear elements: walls (their location line), room separation lines, grids, straight detail lines, sketched railings
(first or last segment), insulation.

| Tool | Takes | Refuses | BimApp |
|---|---|---|---|
| Trim/Extend (corner, single, multiple) | linear elements | parallel lines (no crossing) | A101 |
| Align | a reference, then a target: grids, wall lines and faces, wall ends, lines | a pinned target | A102 |
| Offset | linear elements; a chain of joined walls | a negative distance | A103 |
| Mirror (pick axis, draw axis) | any model or annotation selection | — | A104 |
| Split | walls, separation and detail lines, sketched railings | a point inside a door or window | A105 |
| Split with gap | the same | a gap outside 0.16–30.48 cm | A106 |
| Array (linear, radial) | any selection | a count below 2 | A107, A108 |
| Scale | walls, separation and detail lines (our limit) | walls of different base levels; pinned elements | A109, A110 |
| Pin / Unpin | any element | — | A111 |
| Paste aligned | the clipboard | model elements into views, annotation into levels | A112 |

## Options

| Tool | Option | Values | Default |
|---|---|---|---|
| Align | lock | on, off | off |
| Offset | mode | numerical (a typed distance), graphical (two clicks) | numerical |
| Offset | copy | on, off | off |
| Mirror | copy | on, off | on (our reading of A104: the page says to clear it to move) |
| Split with gap | gap | 0.16–30.48 cm | 2 cm (our rule) |
| Array | count | 2 or more, the original included (our rule) | 2 |
| Array | move to | second (one step), last (the whole span) | second |
| Scale | mode | numerical (factor), graphical (origin, two points) | numerical |
| Paste aligned | target | selected levels, same place, this view, selected views, picked level | — |

## Rules

- Trim/extend works on the infinite lines of the elements: an end moves to the crossing; the part clicked is kept
  (A101). BimApp also trims several elements picked by a box ("Draw a selection box around the elements to trim or
  extend."): drawn from right to left, "the elements do not have to be contained in the box to be selected"; from
  left to right only the elements inside it are taken; the parts on the side "where you click to begin the selection,
  are retained" (A146). This tool does the same with **Trim/Extend ▸ multiple**: after the boundary, click the elements one by one, or
  drag a box from an empty spot (left to right: those inside; right to left: those it touches; the side where the box
  starts is kept). Arc walls are refused. A trimmed or extended wall's doors and windows keep
  their place in the plan (our rule).
- Align: the target moves along the reference's normal; a wall end extends or shortens the wall, a wall line moves it
  (A102).
- Mirror reflects points; a door or window gets the other hand; a rotation r becomes 2·(axis angle) − r.
- Split: each part keeps the type and the instance values; doors and windows go with the part that holds them.
- Array copies are independent elements, not a group (our limit; BimApp can group them, A107).
- Scale: positions and lengths about the origin; thicknesses stay.
- Pinned elements refuse move, rotate, mirror without copy, offset without copy, align, trim/extend, scale and drags;
  delete asks first. A pinned element still moves when its level's elevation changes, and a column with **Moves with
  grids** still follows its grid (A111).
- Paste aligned to levels: the plan position stays; base and top constraints shift to the levels at the same
  difference.
