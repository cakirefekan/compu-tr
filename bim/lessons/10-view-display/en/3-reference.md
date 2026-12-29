---
lesson: 10-view-display
kind: reference
lang: en
title: "Reference: view properties, overrides, templates, underlay, view range"
objectives: [2.3.a, 2.3.b, 2.3.c]
minutes: 10
tool: bim.compu.tr
---

# Reference: view properties, overrides, templates, underlay, view range

The tool's view display (p2a-spec §2.1, §2.2, §3.3, §3.4). "Our rule": a choice of this tool that no BimApp
page makes. The last column is the BimApp 2026 help row (sources.md).

## View properties

| Property | Values | Default | BimApp |
|---|---|---|---|
| **Scale** | 1:1 to 1:5000 | 1:100 (detail callouts 1:20) | View Scale, A132, A133 |
| **Detail level** | coarse, medium, fine | from the scale: 1:200 and smaller coarse, 1:50–1:199 medium, larger fine (our rule) | Detail Level, A134 |
| **Style** | wireframe, hidden line, shaded, consistent colours | hidden line | Visual Style, A135 (BimApp also has Textures and Realistic) |
| Display model | normal, halftone, none | normal | Display Model, A132 |
| **Underlay** | base level (or none), top level, orientation look down / look up | none | Underlay, A145 |
| **View range** | Top, Cut plane, Bottom, View depth: each a level and an offset | top = next level + 0, cut 120 cm, bottom 0, depth = bottom (our offsets; depth = bottom as A114) | View Range, A114 |
| **Template** | a template or none | none | View Template, A132, A142 |

Detail level and compound elements: at coarse, walls, floors and roofs draw only their outline with the coarse fill;
at medium and fine they draw their layers, the same at both. BimApp does the same: at Medium or Fine "the layers of the compound element are represented." and "At Coarse detail level, only the
boundaries of the compound element display." (A160).

Underlay and selection: BimApp has an option for it: with *Select Underlay Elements* on, you are "able to select elements contained in an underlay." (A161); this tool has no such option.

## Overrides (Visibility and graphics…, In this view)

| Override | For | Stored in a template? |
|---|---|---|
| Visible | a category, an element | categories: yes, if Include is ticked; elements: never (A137) |
| Halftone | a category, an element | as above |
| Projection line: colour, weight 1–8, pattern | a category, an element | as above |
| Cut line | a category, an element | as above |
| Fill colour, transparency 0–100 | a category, an element | as above |
| Detail level | a model category | as above |

Which wins (our subset of BimApp ten-step list): element override > category override > the defaults.

## Temporary states (not saved, not exported)

| Command | Does |
|---|---|
| **Temporary hide/isolate** › Hide / Isolate category or element | draws the view without them, or with only them, framed |
| … › **Reset temporary state** | ends it |
| … › Make permanent | turns it into hide overrides (BimApp: Apply Hide/Isolate to View, A139) |
| **Show hidden** | hidden things in colour, the rest pale (A140) |
| **Temporary properties** | template-controlled properties editable for the session (A141) |

## Templates

| Action | Effect | BimApp |
|---|---|---|
| **Make a template from this view** (tree menu; **Make a template from it** in the view's properties) | a template with the view's values, every Include ticked (our rule) | Create Template from Current View, A144 |
| **View template** › **Apply once** | the included values copied once; no link | apply, A142 |
| **View template** › **Assign** | linked: included properties greyed in the view and follow the template | assign, A143 |
| Include (per property) | cleared: the template does not set it; the view keeps its own | A144, A162 ("These view properties will not be overridden when you apply the view template.") |

A template's properties (ours): scale, detail level, display model, style, view range, underlay orientation, far clip,
category overrides. Element overrides are never in a template (A137).

## View range rules (A114, built as quoted)

- In a plan: top ≥ cut ≥ bottom ≥ view depth. In a ceiling plan the range looks up (A114): view depth ≥ top ≥ cut ≥ bottom
  (the order is p2a-spec §3.2).
- Cut: an element the cut plane passes through, drawn with cut lines; projection: between bottom and cut; beyond:
  between view depth and bottom.
- Walls lower than 200 cm are not cut, even where the cut plane passes through them.
- Floors, stairs and ramps below the bottom but within 122 cm of it are drawn as projection (the adjusted range).
