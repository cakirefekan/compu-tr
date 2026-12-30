---
lesson: 11-text-tags
kind: reference
lang: en
title: "Reference: text, text types, leaders, model text, tags"
objectives: [K13.a, K13.b, K13.c, K13.d, K13.e, K14.a, K14.b, K14.c, K14.d]
terms: [text-note, text-type, leader, model-text, tag, tag-all, room-tag, mark]
minutes: 10
tool: bim.compu.tr
---

# Reference: text, text types, leaders, model text, tags

(T) type, (I) instance. Names in the tool are the spec's (bim/docs/p2a-spec.md §2.3).

## Text (system family "Text")

| Parameter | Scope | Values |
|---|---|---|
| font | T | sans, serif, mono (the PDF writes all three as its one embedded sans font) |
| Text size (mm) | T | mm on paper, 2.5 by default |
| bold, italic, underline | T | yes/no |
| width factor | T | 0.1–10, 1 by default; letters wider or narrower, height kept |
| background | T | opaque, transparent |
| border | T | yes/no |
| arrow | T | arrow, dot, none: the leader's end |
| color | T | a colour |
| text | I | the words; Enter starts a new line |
| width | I | mm on paper; 0 = does not wrap |
| horizontal align | I | left, center, right |
| vertical align | I | top, middle, bottom |
| rotation | I | degrees |
| keep readable | I | yes by default |
| leaders | I | each: one or two segments; side left/right; attach top/middle/bottom; its points |

A note's size on screen and in the PDF is its type's **size** on paper at the view's scale: at 1:50 the model is drawn
twice as big as at 1:100, the letters are not. A note belongs to the view it is written in and is drawn nowhere else:
like a dimension, it is view-specific.

## Model text (system family "Model text")

| Parameter | Scope | Values |
|---|---|---|
| font, size, depth | T | size and depth in cm (model size) |
| text, level, offset, rotation, horizontal align | I | |

A model element on a level: drawn in that level's plans and in 3D; not in sections, not in the IFC (spec §5.1, §14).

## Tags (loadable families)

| Tag family | Shows | Of |
|---|---|---|
| Door tag (type Mark) | **Mark** (I) | doors |
| Window tag (type Mark) | **Mark** (I) | windows |
| Room tag (type Name and number) | **Name** and **Number** (I); **Show area** (T) adds the area | rooms |
| Wall, column, component tag | Mark | walls, columns, components |

Tag instance: **Orientation** (horizontal, vertical), **Leader** (yes/no), **leader end** (attached, free). A new
project loads the door, window and room tags. Deleting an element deletes its tags.

## Numbers

| | Given by | A value already used |
|---|---|---|
| door / window **Mark** | the next unused integer of the category, in the order placed | a warning; kept |
| room **Number** | the next number | refused (the tool's rule) |
