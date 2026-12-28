---
lesson: 10-view-display
kind: tutorial
lang: en
title: "View display: scale, detail, style, hiding, templates, underlay, view range"
objectives: [2.3.a, 2.3.b, 2.3.c]
minutes: 50
tool: bim.compu.tr
---

# View display: scale, detail, style, hiding, templates, underlay, view range

Lesson 09 made views; this one sets how they draw. You change a plan's scale, detail level and style, hide and
halftone things in one view only, try the temporary hide and isolate, reveal what is hidden, make a view template and
assign it, show the floor below as an underlay, and move a plan's cut plane.

You need: a browser tab with bim.compu.tr and lesson 01's project (`L01 House`, with the views of lesson 09 if you
kept them). Time: about 50 minutes.

## 1. Scale, detail level, style (2.3.a)

1. Open **Level 0**. With nothing selected, the properties panel shows the view. Set **Scale** to 1:50: the lines and
   texts keep their paper size, so the walls look bigger and the notes smaller next to them.
2. Set **Detail level** to **coarse**: each wall is drawn as one filled outline, with no layers. **medium** and
   **fine** draw the layers (fine also hatches the structure layers in sections, our rule).
3. Set **Style** to **wireframe**, then **shaded**, then back to **hidden line**. In a plan the difference is small;
   open **Section 1** (lesson 09) and try again: wireframe draws every edge, even those behind a wall.

> **In BimApp this is called…** *View Scale* ("Changes the scale of the view as it appears on the drawing sheet."),
> *Detail Level* (coarse, medium or fine, from the Properties palette or the View Control Bar) and *Visual Style*:
> Wireframe "with all edges and lines drawn, but with no surfaces drawn.", Hidden Line, Shaded, Consistent Colors,
> Textures, Realistic. "Custom view scales cannot be applied to other views in the project."
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 2. Hide and halftone in this view only (2.3.a)

1. Open **Visibility and graphics…** from the view's properties. In the row **Door**, clear **Visible**: the door is
   gone from **Level 0**, and only from it. Open **Level 0 (2)**: the door is there.
2. Tick **Visible** again. Select the window; in the block **In this view**, choose **Halftone**: the window is drawn
   pale in this view.
3. Select a wall, **In this view** › **Graphics…**: projection line colour red, weight 6. Only this wall, only here.

> **In BimApp this is called…** *Visibility/Graphics* (VG): "you can override the visibility or graphic display for a
> selected category" in a view, with halftone, line patterns, colours and weights, and a detail level for model
> categories. Per element: *Override Graphics in View › By Element*; "Individual element overrides are not stored in
> view templates." Hiding a category means "all elements of that category are hidden in the view."
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 3. Temporary hide and isolate, and reveal (2.3.a)

1. Select a wall. In the view strip, **Temporary hide/isolate** › **Isolate category**: only walls are drawn, and the
   drawing gets a coloured frame with a label: the view is in a temporary state.
2. **Temporary hide/isolate** › **Reset temporary state**: everything is back. A temporary state is not saved: it is gone when you open
   the project again, and the PDF export ignores it (our rule).
3. Hide the door again permanently (step 2.1). Then **Show hidden**: the hidden door is drawn in colour and everything
   else pale. Select the door, **Unhide**. Turn **Show hidden** off.

> **In BimApp this is called…** *Temporary Hide/Isolate* (Isolate Category, Hide Category, Isolate Element, Hide
> Element; *Reset Temporary Hide/Isolate*; *Apply Hide/Isolate to View* makes it permanent). It reverts when the
> project is closed "unless you make the changes permanent", and "Temporary Hide/Isolate also does not affect
> printing." *Reveal Hidden Elements*: "All hidden elements display in color, and visible elements display in
> half-tone."
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 4. A view template (2.3.a)

1. In **Level 0**: scale 1:50, detail level fine (from step 1). Its menu in the tree (**…**) › **Make a template from this
   view**, name `L10 Plan 1:50`. In the view's properties, **Templates…** opens the template editor: one row per
   property, with an **Include** box on each. Clear **Include** on **View range**: the template will not touch view
   ranges.
2. Open **Level 1**, and in its properties, under **View template**, set **Assign** to `L10 Plan 1:50`. Its scale and detail level
   become 1:50 and fine and are greyed, marked "from template": you cannot change them in the view.
3. In the template editor, set the scale to 1:100. **Level 1** follows by itself: it is linked.
4. Open **Level 0 (2)** and, under **View template**, set **Apply once** to `L10 Plan 1:50`: the values are copied
   once. Change the
   template again: **Level 0 (2)** does not follow.
5. In **Level 1**, switch on **Temporary properties**: the greyed rows become editable for this session; switch it
   off and the template's values are back.

> **In BimApp this is called…** a *View Template*: "A view template is a collection of view properties". Applied, it
> copies its values once; assigned, "Later changes to the view template are automatically applied to any linked
> views." and the controlled properties "display in gray". *Create Template from Current View*; "The Include option
> allows you to select the properties that will be included" in it. *Temporary View Properties* (View Control Bar):
> "Select to enter a temporary view mode."
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 5. An underlay (2.3.b)

1. Open **Level 1**. In its properties, under **Underlay**, set **Base** to **Level 0**. The ground floor's walls, door and window are
   drawn pale under Level 1's own drawing. The underlay's top is set to the level above the base by itself.
2. Set **Orientation** to **looking up**: the underlay is drawn as Level 0's ceiling plan would show it. Set it back
   to **looking down**.
3. The underlay is drawn pale and without the other level's notes (p2a-spec §4.2); it is for drawing over.
   Set the base to none to remove it.

> **In BimApp this is called…** *Underlay* in the view's properties: *Range: Base Level*, *Range: Top Level* ("is
> automatically set to one level above the Base Level."), *Underlay Orientation* Look Up or Look Down. "The underlay
> displays in halftone in the plan view."
> https://example.invalid/removed-link

## 6. The view range (2.3.c)

1. Open **Level 0 (2)**. In its properties, **View range**: **Top** Level 1 + 0, **Cut plane** 120 cm, **Bottom**
   Level 0 + 0, **View depth** Level 0 + 0.
2. Set **Cut plane** to 80 cm. The window (sill 90 cm) is no longer cut: the wall on grid 2 is drawn whole, without
   its window. Set it back to 120 cm.
3. Draw a garden wall 150 cm high (top unconnected, height 150) through the room. At 120 cm it crosses the cut plane,
   yet it is drawn in projection, not cut: walls lower than 2 m are not cut (as quoted below).
4. Try a **Cut plane** above **Top**: the tool refuses; the four planes must stay in order, top ≥ cut ≥ bottom ≥ depth.

> **In BimApp this is called…** the *View Range*: "The horizontal planes that define the view range are Top, Cut
> Plane, and Bottom."; "By default, the view depth coincides with the bottom clip plane." Cut elements are drawn with
> "the cut line weight of the element category"; elements in the view depth with "the <Beyond> line style". "Walls
> shorter than 6 feet (or 2 meters) are not cut, even if they intersect the cut plane." Floors, stairs and ramps use
> "an adjusted range that is 4 feet (about 1.22 meters) below the bottom of the primary range."
> https://example.invalid/removed-link

## 7. Export

**PDF**: tick **Level 0**, **Level 0 (2)** and **Level 1**, **Download PDF**. The PDF shows what the views show, without temporary
states.

## What you learned

- Scale, detail level and style belong to each view.
- A category or an element can be hidden, halftoned or drawn differently in one view, without touching the model.
- Temporary hide/isolate is for looking, not for drawings; reveal shows what is hidden.
- A template carries view properties: applied once, or assigned and followed; Include chooses which properties.
- An underlay shows another level pale under a plan.
- The view range's four planes decide what a plan cuts, sees and sees beyond.
