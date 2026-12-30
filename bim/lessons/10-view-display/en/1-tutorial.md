---
lesson: 10-view-display
kind: tutorial
lang: en
title: "View display: scale, detail, style, hiding, templates, underlay, view range"
objectives: [K11.a, K11.b, K11.c]
terms: [view-scale, detail-level, visual-style, visibility, temporary-hide, halftone, view-template, underlay, view-range, cut-plane]
minutes: 50
tool: bim.compu.tr
---

# View display: scale, detail, style, hiding, templates, underlay, view range

Lesson 09 made views; this one sets how they draw. You change a plan's scale, detail level and style, hide and
halftone things in one view only, try the temporary hide and isolate, reveal what is hidden, make a view template and
assign it, show the floor below as an underlay, and move a plan's cut plane.

You need: a browser tab with bim.compu.tr and lesson 01's project (`L01 House`, with the views of lesson 09 if you
kept them). Time: about 50 minutes.

## 1. Scale, detail level, style (K11.a)

1. Open **Level 0**. With nothing selected, the properties panel shows the view. Set **Scale** to 1:50: the lines and
   texts keep their paper size, so the walls look bigger and the notes smaller next to them.
2. Set **Detail level** to **coarse**: each wall is drawn as one filled outline, with no layers. **medium** and
   **fine** draw the layers (fine also hatches the structure layers in sections).
3. Set **Drawing style** to **wireframe**, then **shaded**, then back to **hidden line**. In a plan the difference is small;
   open **Section 1** (lesson 09) and try again: wireframe draws every edge, even those behind a wall.

## 2. Hide and halftone in this view only (K11.a)

1. Open **Visibility and lines…** from the view chip (the drawing's top left). In the row **Door**, clear **Visible**: the door is
   gone from **Level 0**, and only from it. Open **Level 0 (2)**: the door is there.
2. Tick **Visible** again. Select the window; in the block **In this view**, choose **Halftone**: the window is drawn
   pale in this view.
3. Select a wall, **In this view** › **Graphics…**: projection line colour red, weight 6. Only this wall, only here.

## 3. Temporary hide and isolate, and reveal (K11.a)

1. Select a wall. In the view chip, **Temporary hide/isolate** › **Isolate category**: only walls are drawn, and the
   drawing gets a coloured frame with a label: the view is in a temporary state.
2. **Temporary hide/isolate** › **Reset temporary state**: everything is back. A temporary state is not saved: it is gone when you open
   the project again, and the PDF export ignores it.
3. Hide the door again permanently (step 2.1). Then **Show hidden**: the hidden door is drawn in colour and everything
   else pale. Select the door, **Unhide**. Turn **Show hidden** off.

## 4. A view template (K11.a)

1. In **Level 0**: scale 1:50, detail level fine (from step 1). Its menu in the Project panel (**…**) › **Make a template from this
   view**, name `L10 Plan 1:50`. In the view's properties (**All view settings…**), **Templates…** opens the template editor: one row per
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

## 5. An underlay (K11.b)

1. Open **Level 1**. In its properties, under **Underlay**, set **Base** to **Level 0**. The ground floor's walls, door and window are
   drawn pale under Level 1's own drawing. The underlay's top is set to the level above the base by itself.
2. Set **Orientation** to **looking up**: the underlay is drawn as Level 0's ceiling plan would show it. Set it back
   to **looking down**.
3. The underlay is drawn pale and without the other level's notes (p2a-spec §4.2); it is for drawing over.
   Set the base to none to remove it.

## 6. The view range (K11.c)

1. Open **Level 0 (2)**. In its properties, **View range**: **Top** Level 1 + 0, **Cut plane** 120 cm, **Bottom**
   Level 0 + 0, **View depth** Level 0 + 0.
2. Set **Cut plane** to 80 cm. The window (sill 90 cm) is no longer cut: the wall on grid 2 is drawn whole, without
   its window. Set it back to 120 cm.
3. Draw a garden wall 150 cm high (top unconnected, height 150) through the room. At 120 cm it crosses the cut plane,
   yet it is drawn in projection, not cut: walls lower than 2 m are not cut (the tool's rule: a low wall is drawn as
   something you look down on).
4. Try a **Cut plane** above **Top**: the tool refuses; the four planes must stay in order, top ≥ cut ≥ bottom ≥ depth.

## 7. Export

**File menu** › **Download views as PDF…**: tick **Level 0**, **Level 0 (2)** and **Level 1**, **Download PDF**. The PDF shows what the views show, without temporary
states.

Open the PDF and check it:

- [ ] Three pages, one per view you ticked.
- [ ] **Level 0** is drawn at 1:50, its window pale and one wall with a heavy red line.
- [ ] **Level 1** is at the template's scale, 1:100, since you changed the template in step 4.
- [ ] On **Level 0 (2)** the 150 cm garden wall is drawn in projection, not as a cut wall.
- [ ] No page has the coloured frame of a temporary state.

A box you cannot tick names the step to look at again.

## What you learned

- Scale, detail level and style belong to each view.
- A category or an element can be hidden, halftoned or drawn differently in one view, without touching the model.
- Temporary hide/isolate is for looking, not for drawings; reveal shows what is hidden.
- A template carries view properties: applied once, or assigned and followed; Include chooses which properties.
- An underlay shows another level pale under a plan.
- The view range's four planes decide what a plan cuts, sees and sees beyond.
