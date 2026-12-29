---
lesson: 09-views
kind: tutorial
lang: en
title: "Views: plans, ceiling plans, sections, elevations, callouts, drafting, 3D, cameras, crop, duplicates"
objectives: [2.2.a, 2.2.b, 2.2.c, 2.2.d, 2.2.e, 2.2.f, 2.2.g, 2.2.h]
minutes: 60
tool: bim.compu.tr
---

# Views: plans, ceiling plans, sections, elevations, callouts, drafting, 3D, cameras, crop, duplicates

A model is one thing; its drawings are many. In this lesson you look at lesson 01's house through every kind of view
the tool has: floor and ceiling plans, a section and an elevation, a detail callout, a drafting view and a reference
to it, the 3D view with a section box, a camera, a cropped plan, and three kinds of duplicate. At the end you export
the views as one PDF.

You need: a browser tab with bim.compu.tr and the project you saved in lesson 01 (`L01 House`). Time: about 60
minutes.

## 1. The views a project already has

1. **Open** lesson 01's file. In the project tree, the views are listed by kind: **Floor plans** (Level 0, Level 1),
   **Ceiling plans** (Level 0 (ceiling), Level 1 (ceiling)), **Elevations** (North, South, East, West) and **3D**.
   The level Parapet has no plans: you cleared **Has a plan** for it in lesson 01.
2. Click a view to open it as a tab above the drawing. With nothing selected, the properties panel shows the view's
   own properties: its scale (1:100), detail level, style, and for plans the view range.

A view is a way of looking at the model with its own settings. Changing the model changes every view; changing a
view's settings changes only that view.

## 2. A floor plan and a ceiling plan (2.2.a)

1. **New plan…**: **Kind** **Floor plan**, **Level** **Level 0**, **Make**. A second plan of the level appears: **Level 0 (2)**.
   You will crop it in step 8.
2. Open **Level 0 (ceiling)**. A ceiling plan looks up from its cut height: the walls are cut as in the plan, the
   door is only a gap in its wall, and the floor below is not drawn. It has the plan's layout, not a mirror image.

> **In BimApp this is called…** *Floor Plan* and *Reflected Ceiling Plan* (View tab › Create › Plan Views). In the
> *New Plan* dialog you choose levels; to make another plan of a level that has one, clear *Do not duplicate
> existing views*. "A reflected ceiling plan's view direction is up from the cut plane."
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 3. A section and an elevation (2.2.b)

1. In **Level 0**, choose **Section**. Click (400, −200), then (400, 800): a section line across the house, looking
   to the left of the line (towards grid 1). **Section 1** appears under **Sections**.
2. Click the section line to select it: its two ends and its depth (a round handle on the far edge of its box) can be
   dragged. Drag the depth handle to x = −100: the section now sees as far as the wall on grid 1 (or type its depth,
   **Far clip offset**, in the section's own properties). Double-click the section head to open it. Levels and grids are drawn across it; the
   walls the line passes through are cut, the wall beyond is seen.
3. Back in **Level 0**, choose **Elevation**, click at (400, −300), outside the wall on grid A, then click once north of
   that point: the arrow points to the second click. **Elevation 1** appears under **Elevations**; open it: the wall on grid A with its door,
   seen straight on, not cut.

> **In BimApp this is called…** a *Section* (View tab › Create): "Open a plan, section, elevation, or detail view.",
> click the start and the end; after that the section line and its crop are selected, and when you drag the crop's
> controls "The depth of the section view changes accordingly." An *Elevation*: the default template comes with
> "4 elevation views are included: north, south, east, and west."; while placing a new one, "you can press Tab to
> change the position of the arrowhead."
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 4. A detail callout (2.2.c)

1. In **Section 1**, choose **Callout ▸ detail** and click two opposite corners of a box around the top of the wall
   on grid A, where it meets the floor of Level 1. **Detail 1** appears under **Details**, at 1:20 and fine detail level.
2. Open it: the same model, closer, with every wall layer drawn. Its box stays in **Section 1**: the section is its
   parent. Delete **Section 1** for a moment and see **Detail 1** go with it; then **Undo**.

> **In BimApp this is called…** a *Callout*. "You can add a callout to a plan, section, detail, or elevation view."
> "If the parent view is deleted, the callout is also deleted." A detail callout makes a detail view; a view callout
> makes a view of the parent's type.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 5. A drafting view, and a callout that refers to it (2.2.d, 2.2.c)

1. **New drafting view…**: **Name** `Parapet detail`, **Scale** 1:10, **Make**. It opens empty under **Drafting views**:
   there is no model in it, only what you draw. Draw three lines in it with **Detail line** (lesson 12 teaches detail
   lines; any lines will do).
2. Open **Level 0** and choose **Callout ▸ reference**. In the tool options pick **Parapet detail** as the view it **Points to**,
   and click two opposite corners of a box over the wall on grid B. No new view is made: the box in the plan points to the drafting view.

> **In BimApp this is called…** a *Drafting View*, for "unassociated, view-specific details that are not part of the
> modeled design."; its dialog asks you to "enter a value for Name, and select a value for Scale." A reference
> callout uses *Reference Other View*, to reference "any detail or drafting view listed in the Project Browser".
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 6. The 3D view and its section box (2.2.e)

1. Open **3D**. With nothing selected, tick **Section box** in the view's properties: a box appears around the model.
2. Below it, the box's two corners are numbers: set the third value (the height) of **Box, high corner** to 150 cm
   above Level 0: the model is cut there, and you look into the rooms from above. (The box can also be dragged by the small
   square control on each of its six faces in the 3D view; here the typed value is enough.) The box belongs to this view: other views do not change.

> **In BimApp this is called…** the *Section Box*: "On the Properties palette, under Extents, select the Section Box
> option."; "use a section box to clip the viewable portion of a 3D view." Its drag controls resize it.
> https://example.invalid/removed-link

## 7. A camera view (2.2.f)

1. Open **Level 0** and choose **Camera**. Click at (−400, −400) for the camera, then at (400, 300) for the target.
   **3D 1** appears under **3D** and opens: a perspective from a person's eye height (160 cm above the level, our
   rule), looking at the house's corner.
2. In its properties, clear **Perspective**: the same camera, drawn without perspective (parallel lines stay
   parallel).

> **In BimApp this is called…** a *Camera* (View tab › 3D View drop-down): "Click in the drawing area to place the
> camera.", then the target; BimApp names them 3D View1, 3D View2, …. For an orthographic one, "On the Options Bar,
> clear the Perspective option."
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 8. Crop a plan (2.2.g)

1. Open **Level 0 (2)**. In the view strip under the tabs, tick **Crop** and **Region**: a box is drawn around the
   whole drawing.
2. Click the box's edge to select it: its corners are handles. Drag a right-hand corner left until the right edge is
   at x = 400: only the left half of the house is drawn. Walls are cut off at the box.
3. With nothing selected, tick **Annotation crop** in the view's properties: a second, slightly larger box. A tag or a note that the annotation crop touches is not
   drawn at all, not half drawn.

> **In BimApp this is called…** the *Crop Region* (*Crop View*, *Crop Region Visible*, *Annotation Crop* in the view's
> properties). The model crop cuts model and detail elements; the annotation crop "fully crops annotation elements
> when it touches any portion of the annotation element."
> https://example.invalid/removed-link

## 9. Duplicate a view three ways (2.2.h)

1. In the tree, open the small menu (**…**) of **Level 0**: **Duplicate (view only)**. **Level 0 (3)** has the model and the
   view's settings, but no annotation: no room tag.
2. **Duplicate (with annotation)**: **Level 0 (4)** has the room tag too. Move the tag in **Level 0 (4)**: the tag in
   **Level 0** does not move. The two views are independent from now on.
3. **Dependent copy**: **Level 0 - 1** is listed indented under **Level 0**. Change the scale of **Level 0** to
   1:50: **Level 0 - 1** follows. Crop **Level 0 - 1** to the right half: **Level 0** keeps its own crop. In this tool
   a dependent view keeps only its own name and crop (our rule).

> **In BimApp this is called…** *Duplicate View*: *Duplicate* ("An exact duplicate of the view is created, without the
> annotation and detailing items."), *Duplicate with Detailing* (the model geometry "as well as the annotation and
> detailing elements") and *Duplicate as Dependent*: dependent views "remain synchronous with the primary view and all
> other dependent views."
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 10. Export the views as PDF

**PDF** in the top bar, tick **Level 0**, **Level 0 (ceiling)**, **Section 1**, **Elevation 1**, **Detail 1**,
**Parapet detail**, **Level 0 (2)** and **Level 0 - 1**, then **Download PDF**: one page per view, each at its scale, with the
view's name and scale at the bottom left. 3D views are not written to the PDF in this tool (p2a-spec §4.7).

## What you learned

- Each view has its own settings; the model is shared.
- Plans cut the model and look down; ceiling plans look up.
- A section cuts along a line and sees to a depth; an elevation looks at the model without cutting it.
- A callout is a closer view inside another; deleting its parent deletes it. A reference callout points to a view
  that exists.
- A drafting view has no model.
- A section box cuts the 3D view; a camera looks from an eye point to a target.
- The crop limits what a view draws; the annotation crop drops whole notes, never parts.
- Duplicate copies a view without notes, with notes, or as a dependent that follows its primary.
