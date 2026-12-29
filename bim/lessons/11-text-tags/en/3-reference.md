---
lesson: 11-text-tags
kind: reference
lang: en
title: "Reference: text, text types, leaders, model text, tags"
objectives: [3.1.a, 3.1.b, 3.1.c, 3.1.d, 3.1.e, 3.2.a, 3.2.b, 3.2.c, 3.2.d]
minutes: 10
tool: bim.compu.tr
---

# Reference: text, text types, leaders, model text, tags

(T) type, (I) instance. Names in the tool are the spec's (bim/docs/p2a-spec.md §2.3); the last column is the BimApp 2026
help's name (sources.md A201–A216), empty where no page was opened for it.

## Text (system family "Text")

| Parameter | Scope | Values | In BimApp |
|---|---|---|---|
| font | T | sans, serif, mono (the PDF writes all three as its one embedded sans font) | *Text Font* (default Arial) |
| Text size (mm) | T | mm on paper, 2.5 by default | *Text Size* |
| bold, italic, underline | T | yes/no | *Bold*, *Italic*, *Underline* |
| width factor | T | 0.1–10, 1 by default; letters wider or narrower, height kept | *Width Factor* |
| background | T | opaque, transparent | *Background* |
| border | T | yes/no | *Show Border* |
| arrow | T | arrow, dot, none: the leader's end | *Leader Arrowhead* |
| color | T | a colour | *Color* |
| text | I | the words; Enter starts a new line | (typed in the note) |
| width | I | mm on paper; 0 = does not wrap | the text box's width |
| horizontal align | I | left, center, right | *Horizontal Align* |
| vertical align | I | top, middle, bottom | *Vertical Align* |
| rotation | I | degrees | the rotate control |
| keep readable | I | yes by default | *Keep Readable* |
| leaders | I | each: one or two segments; side left/right; attach top/middle/bottom; its points | *Left/Right Attachment*; *One Segment*, *Two Segments* (*Curved*: not in the tool) |

A note's size on screen and in the PDF is its type's **size** on paper at the view's scale: at 1:50 the model is drawn
twice as big as at 1:100, the letters are not. A note belongs to the view it is written in and is drawn nowhere else,
in BimApp too: "Like dimensions, text notes are view-specific annotation objects." (A283).

## Model text (system family "Model text")

| Parameter | Scope | Values | In BimApp |
|---|---|---|---|
| font, size, depth | T | size and depth in cm (model size) | *Text Font*, *Text Size* (and *Depth*) |
| text, level, offset, rotation, horizontal align | I | | (Edit Text; work plane) |

A model element on a level: drawn in that level's plans and in 3D; not in sections, not in the IFC (spec §5.1, §14).

## Tags (loadable families)

| Tag family | Shows | Of | In BimApp |
|---|---|---|---|
| Door tag (type Mark) | **Mark** (I) | doors | a door tag shows *Mark* |
| Window tag (type Mark) | **Mark** (I) (our rule) | windows | a window tag shows *Type Mark*; for sequential numbers it is changed "from Type Mark to Mark" (A280) |
| Room tag (type Name and number) | **Name** and **Number** (I); **Show area** (T) adds the area | rooms | room number, name, computed area, volume |
| Wall, column, component tag | Mark | walls, columns, components | (not opened) |

Tag instance: **Orientation** (horizontal, vertical), **Leader** (yes/no), **leader end** (attached, free). A new
project loads the door, window and room tags (our rule). Deleting an element deletes its tags.

## Numbers

| | Given by | A value already used |
|---|---|---|
| door / window **Mark** | the next unused integer of the category, in the order placed | a warning; kept |
| room **Number** | the next number | refused (the tool's rule; BimApp warns, A70) |
