---
lesson: 09-views
kind: reference
lang: en
title: "Reference: kinds of view, their defaults, crop and duplicates"
objectives: [2.2.a, 2.2.b, 2.2.c, 2.2.d, 2.2.e, 2.2.f, 2.2.g, 2.2.h]
minutes: 10
tool: bim.compu.tr
---

# Reference: kinds of view, their defaults, crop and duplicates

The tool's views (p2a-spec §2.1, §3). "Our rule": a choice of this tool that no BimApp page makes. The last
column is the BimApp 2026 help page (sources.md).

## Kinds of view

| Kind (tree group) | Made by | Looks | Defaults (our rules unless quoted) | BimApp |
|---|---|---|---|---|
| Floor plan (**Floor plans**) | a new level with a plan; **New plan…** | down from the cut height | 1:100; cut 120 cm; crop off | Floor Plan, A113 |
| Ceiling plan (**Ceiling plans**) | the same | up from the cut height ("view direction is up", A114) | as the plan; drawn in the plan's layout | Reflected Ceiling Plan, A113 |
| Section (**Sections**; detail sections under **Details**) | **Section**, two clicks | across the line, to a depth; cuts | 1:100; far clip with a line; crop on | A115, A116 |
| Elevation (**Elevations**) | four with a new project; **Elevation** | towards its arrow; does not cut | 1:100; crop on | A117, A118 |
| Detail callout (**Details**) | **Callout ▸ detail** in a plan, section or elevation | as its parent | 1:20, fine, annotation crop on | A119, A120, A122 |
| View callout (with its parent's kind) | **Callout ▸ view** | as its parent | the parent's scale | A120 |
| Reference callout (a box, no view) | **Callout ▸ reference** | — | points to a detail or drafting view | A121 |
| Drafting view (**Drafting views**) | **New drafting view…** | no model | name and scale as typed | A123, A124 |
| 3D (**3D**) | one per project | the whole model, orbit | no section box | A127 |
| Camera (**3D**, "3D 1", …) | **Camera** in a plan, two clicks | from the eye to the target | perspective on; eye 160 cm above the level (our rule) | A125, A126 |

Names (our words): a plan is named after its level, a second one " (2)"; a ceiling plan "<level> (ceiling)";
"Section 1", "Elevation 1", "Detail 1", "3D 1". BimApp names a new camera view "3D View1, 3D View2, and so on" (A154);
its naming of sections and callouts was not verified.

Section box: in this tool its corners are typed (**Box, low corner**, **Box, high corner**), or the box is dragged in
the 3D view by the control on each of its six faces (a face moves along its own axis). It is not shown in other views.
In BimApp you "Select the section box and use the drag controls to modify the extents" in the 3D view, and it can be
shown in another view: "right-click the 3D view name, and click Show Section Box." (A152). A BimApp camera's field of
view is changed on its crop: "Drag the handles to vary the field of view (FOV)." (A153).

## Crop

| Property | Meaning | Default | BimApp (A128, A132) |
|---|---|---|---|
| **Crop** | model and detail elements are cut at the box | plans off; sections, elevations, callouts on | Crop View |
| **Show crop region** (strip: **Region**) | the box is drawn; clicked on its edge, its corners can be dragged | as Crop | Crop Region Visible |
| **Annotation crop** | a second box, a margin larger; a note it touches is not drawn | off in primary views, on in dependents and callouts (as A128) | Annotation Crop |

3D cameras in perspective have no annotation crop (A128: "Perspective 3D views do not support the annotation crop region.").

## Duplicates

| Menu | Copies | Afterwards | BimApp (A129, A130) |
|---|---|---|---|
| **Duplicate (view only)** | the view's settings, no annotation | independent | Duplicate |
| **Duplicate (with annotation)** | settings and every annotation of the view | independent | Duplicate with Detailing |
| **Dependent copy** (named "Level 0 - 1") | a view linked to its primary | settings and annotation shared; own name and crop (our rule) | Duplicate as Dependent |

Refused (our rules): a dependent of a dependent; a dependent of a drafting or 3D view. BimApp refuses the first too:
"You cannot create a dependent view from another dependent view." (A151).

What a dependent keeps of its own. Here: its name and its crop; everything else is the primary's. In BimApp (A150) the
primary and its dependents stay in step on, among others, View Scale, Detail Level, Visibility settings, Visual
Style, Underlay, Phase, View Template and View Range, while "The following properties can vary between the primary
view and dependent views:" Orientation, Identity Data properties (not View Template), Extent properties (not View
Range or Associated Level), Scope Box, project and shared parameters. So in BimApp a dependent can also have its own
*Title on Sheet*; here it cannot. A dependent can be placed on a sheet, here as in BimApp (lesson 14).

## Deleting

Deleting a view deletes its callouts (A119), its dependents, its annotation and the reference callouts that point to it.
