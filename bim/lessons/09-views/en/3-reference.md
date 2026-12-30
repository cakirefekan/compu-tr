---
lesson: 09-views
kind: reference
lang: en
title: "Reference: kinds of view, their defaults, crop and duplicates"
objectives: [K10.a, K10.b, K10.c, K10.d, K10.e, K10.f, K10.g, K10.h]
terms: [floor-plan, ceiling-plan, section, elevation, callout, drafting-view, view-3d, camera, section-box, crop-region, duplicate-view]
minutes: 10
tool: bim.compu.tr
---

# Reference: kinds of view, their defaults, crop and duplicates

The tool's views (p2a-spec §2.1, §3). Every row is the tool's rule.

## Kinds of view

| Kind (Project panel group) | Made by | Looks | Defaults |
|---|---|---|---|
| Floor plan (**Floor plans**) | a new level with a plan; **New plan…** | down from the cut height | 1:100; cut 120 cm; crop off |
| Ceiling plan (**Ceiling plans**) | the same | up from the cut height | as the plan; drawn in the plan's layout |
| Section (**Sections**; detail sections under **Details**) | **Section**, two clicks | across the line, to a depth; cuts | 1:100; far clip with a line; crop on |
| Elevation (**Elevations**) | four with a new project; **Elevation** | towards its arrow; does not cut | 1:100; crop on |
| Detail callout (**Details**) | **Callout ▸ detail** in a plan, section or elevation | as its parent | 1:20, fine, annotation crop on |
| View callout (with its parent's kind) | **Callout ▸ view** | as its parent | the parent's scale |
| Reference callout (a box, no view) | **Callout ▸ reference** | — | points to a detail or drafting view |
| Drafting view (**Drafting views**) | **New drafting view…** | no model | name and scale as typed |
| 3D (**3D**) | one per project | the whole model, orbit | no section box |
| Camera (**3D**, "3D 1", …) | **Camera** in a plan, two clicks | from the eye to the target | perspective on; eye 160 cm above the level |

Names (our words): a plan is named after its level, a second one " (2)"; a ceiling plan "<level> (ceiling)";
"Section 1", "Elevation 1", "Detail 1", "3D 1". 
Section box: in this tool its corners are typed (**Box, low corner**, **Box, high corner**), or the box is dragged in
the 3D view by the control on each of its six faces (a face moves along its own axis). It is not shown in other views.

## Crop

| Property | Meaning | Default |
|---|---|---|
| **Crop** | model and detail elements are cut at the box | plans off; sections, elevations, callouts on |
| **Show crop region** (view chip: **Region**) | the box is drawn; clicked on its edge, its corners can be dragged | as Crop |
| **Annotation crop** | a second box, a margin larger; a note it touches is not drawn | off in primary views, on in dependents and callouts |

3D cameras in perspective have no annotation crop.

## Duplicates

| Menu | Copies | Afterwards |
|---|---|---|
| **Duplicate (view only)** | the view's settings, no annotation | independent |
| **Duplicate (with annotation)** | settings and every annotation of the view | independent |
| **Dependent copy** (named "Level 0 - 1") | a view linked to its primary | settings and annotation shared; own name and crop |

Refused: a dependent of a dependent; a dependent of a drafting or 3D view.

What a dependent keeps of its own. Here: its name and its crop; everything else is the primary's: scale, detail
level, style, visibility, underlay, template and view range stay in step. So a dependent cannot have its own title on
a sheet. A dependent can be placed on a sheet (lesson 14).

## Deleting

Deleting a view deletes its callouts, its dependents, its annotation and the reference callouts that point to it.
