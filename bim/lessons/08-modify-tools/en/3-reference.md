---
lesson: 08-modify-tools
kind: reference
lang: en
title: "Reference: the modify tools, their options and their rules"
objectives: [K08.b, K08.c, K08.d, K08.e, K08.f, K08.g, K08.h]
terms: [trim-extend, align, offset-tool, mirror, split, array, scale-tool, pin, paste-in-place]
minutes: 10
tool: bim.compu.tr
---

# Reference: the modify tools, their options and their rules

The tool's modify group (p2a-spec §6, §11). Every row is the tool's rule.

## Which elements each tool takes

Linear elements: walls (their location line), room boundaries, grids, straight detail lines, sketched railings
(first or last segment), insulation.

| Tool | Takes | Refuses |
|---|---|---|
| Trim/Extend (corner, single, multiple) | linear elements | parallel lines (no crossing) |
| Align | a reference, then a target: grids, wall lines and faces, wall ends, lines | a pinned target |
| Offset | linear elements; a chain of joined walls | a negative distance |
| Mirror (pick axis, draw axis) | any model or annotation selection | — |
| Split | walls, separation and detail lines, sketched railings | a point inside a door or window |
| Split with gap | the same | a gap outside 0.16–30.48 cm |
| Array (linear, radial) | any selection | a count below 2 |
| Scale | walls, separation and detail lines (our limit) | walls of different base levels; pinned elements |
| Pin / Unpin | any element | — |
| Paste aligned | the clipboard | model elements into views, annotation into levels |

## Options

| Tool | Option | Values | Default |
|---|---|---|---|
| Align | lock | on, off | off |
| Offset | mode | numerical (a typed distance), graphical (two clicks) | numerical |
| Offset | copy | on, off | off |
| Mirror | copy | on, off | on (clear it to move instead of copying) |
| Split with gap | gap | 0.16–30.48 cm | 2 cm |
| Array | count | 2 or more, the original included | 2 |
| Array | move to | second (one step), last (the whole span) | second |
| Scale | mode | numerical (factor), graphical (origin, two points) | numerical |
| Paste aligned | target | selected levels, same place, this view, selected views, picked level |

## Rules

- Trim/extend works on the infinite lines of the elements: an end moves to the crossing; the part clicked is kept.
  With **Trim/Extend ▸ multiple**, several elements can be taken at once: after the boundary, click the elements one by one, or
  drag a box from an empty spot (left to right: those inside; right to left: those it touches; the side where the box
  starts is kept). Arc walls are refused. A trimmed or extended wall's doors and windows keep
  their place in the plan.
- Align: the target moves along the reference's normal; a wall end extends or shortens the wall, a wall line moves it.
- Mirror reflects points; a door or window gets the other hand; a rotation r becomes 2·(axis angle) − r.
- Split: each part keeps the type and the instance values; doors and windows go with the part that holds them.
- Array copies are independent elements, not a group.
- Scale: positions and lengths about the origin; thicknesses stay.
- Pinned elements refuse move, rotate, mirror without copy, offset without copy, align, trim/extend, scale and drags;
  delete asks first. A pinned element still moves when its level's elevation changes, and a column with **Moves with
  grids** still follows its grid.
- Paste aligned to levels: the plan position stays; base and top constraints shift to the levels at the same
  difference.
