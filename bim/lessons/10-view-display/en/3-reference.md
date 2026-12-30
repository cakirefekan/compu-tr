---
lesson: 10-view-display
kind: reference
lang: en
title: "Reference: view properties, overrides, templates, underlay, view range"
objectives: [K11.a, K11.b, K11.c]
terms: [view-scale, detail-level, visual-style, visibility, temporary-hide, halftone, view-template, underlay, view-range, cut-plane]
minutes: 10
tool: bim.compu.tr
---

# Reference: view properties, overrides, templates, underlay, view range

The tool's view display (p2a-spec §2.1, §2.2, §3.3, §3.4). Every row is the tool's rule.

## View properties

| Property | Values | Default |
|---|---|---|
| **Scale** | 1:1 to 1:5000 | 1:100 (detail callouts 1:20) |
| **Detail level** | coarse, medium, fine | from the scale: 1:200 and smaller coarse, 1:50–1:199 medium, larger fine |
| **Drawing style** | wireframe, hidden line, shaded, consistent colours | hidden line |
| Display model | normal, halftone, none | normal |
| **Underlay** | base level (or none), top level, orientation look down / look up | none |
| **View range** | Top, Cut plane, Bottom, View depth: each a level and an offset | top = next level + 0, cut 120 cm, bottom 0, depth = bottom |
| **Template** | a template or none | none |

Detail level and compound elements: at coarse, walls, floors and roofs draw only their outline with the coarse fill;
at medium and fine they draw their layers, the same at both.

Underlay: the base level's plan (or, looking up, its ceiling plan) drawn pale and without its notes, for reference while
you draw on the view's own level.

## Overrides (Visibility and lines…, In this view)

| Override | For | Stored in a template? |
|---|---|---|
| Visible | a category, an element | categories: yes, if Include is ticked; elements: never |
| Halftone | a category, an element | as above |
| Projection line: colour, weight 1–8, pattern | a category, an element | as above |
| Cut line | a category, an element | as above |
| Fill colour, transparency 0–100 | a category, an element | as above |
| Detail level | a model category | as above |

Which wins: element override > category override > the defaults.

## Temporary states (not saved, not exported)

| Command | Does |
|---|---|
| **Temporary hide/isolate** › Hide / Isolate category or element | draws the view without them, or with only them, framed |
| … › **Reset temporary state** | ends it |
| … › Make permanent | turns it into hide overrides |
| **Show hidden** | hidden things in colour, the rest pale |
| **Temporary properties** | template-controlled properties editable for the session |

## Templates

| Action | Effect |
|---|---|
| **Make a template from this view** (Project panel menu; **Make a template from it** in the view's properties) | a template with the view's values, every Include ticked |
| **View template** › **Apply once** | the included values copied once; no link |
| **View template** › **Assign** | linked: included properties greyed in the view and follow the template |
| Include (per property) | cleared: the template does not set it; the view keeps its own |

A template's properties (ours): scale, detail level, display model, style, view range, underlay orientation, far clip,
category overrides. Element overrides are never in a template.

## View range rules

- In a plan: top ≥ cut ≥ bottom ≥ view depth. In a ceiling plan the range looks up: view depth ≥ top ≥ cut ≥ bottom
  (the order is p2a-spec §3.2).
- Cut: an element the cut plane passes through, drawn with cut lines; projection: between bottom and cut; beyond:
  between view depth and bottom.
- Walls lower than 200 cm are not cut, even where the cut plane passes through them.
- Floors, stairs and ramps below the bottom but within 122 cm of it are drawn as projection (the adjusted range).
