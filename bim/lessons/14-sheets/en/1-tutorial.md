---
lesson: 14-sheets
kind: tutorial
lang: en
title: "Two sheets: views placed and adjusted, a title block filled in, a revision, one PDF"
objectives: [3.6.a, 3.6.b]
minutes: 50
tool: bim.compu.tr
---

# Two sheets: views placed and adjusted, a title block filled in, a revision, one PDF

In this lesson you put a small house on two A3 sheets. On the first sheet goes the ground floor plan, made the right
size with its crop, with its own title; on the second a section and the door schedule. You fill in the title block,
once for the whole project and once for each sheet, add a revision with a cloud, make a sheet list and export both
sheets as one PDF.

Keep to the numbers, names and values: the mirror task (5-mirror-task.md) checks the sheet list and the PDF.

You need: a browser tab with bim.compu.tr. Time: about 50 minutes.

## 1. A house, a section, a door schedule

1. **New**. **Project name** `L14 Sheets`.
2. In the **Level 0** plan: **Wall ▸ Rectangle**; click (0, 0), then (1000, 600). **Door**: one on the lower wall at
   x ≈ 300, one at x ≈ 700.
3. **Section**: click (500, -200), then (500, 800): a section across the house.
4. In the project tree, **Schedules** › **New schedule…**, **Category** **Door**, **OK**. Close its panel.

## 2. Project information: once for every sheet

**Project information** (top bar). Type **Client name** `Ege Yapı`, **Project number** `2026-14`, **Project
address** `İzmir`; **OK**. These values belong to the project, not to a sheet: every title block shows the same.

> **In BimApp this is called…** Project Information (Manage tab › Settings › Project Information): "Project-specific
> information is data that remains the same on all sheets of a project."
> https://example.invalid/removed-link

## 3. Two sheets

1. **New sheet** (top bar). The list shows the title block types; keep **A3 landscape**. **Sheet number** `A101`,
   **Sheet name** `Ground floor plan`; **Make**. The sheet opens in a tab: the paper with the title block, and in its
   right column the client, the project number and the address you typed.
2. **New sheet** again: **A3 landscape**, `A102`, `Section and doors`, **Make**. In the tree, **Sheets** lists
   both.

> **In BimApp this is called…** a sheet (View tab › Sheet Composition › Sheet; "Select None to create a Sheet without a
> title block."). https://example.invalid/removed-link

## 4. Sheet information: on the sheet or in the properties

1. Open **A101**. Double-click the **Drawn by** field in the title block: a box opens in place. Type `L14-A`, Enter.
2. Open **A102**. With nothing selected the properties show the sheet: **Drawn by** `L14-B`, **Checked by** your
   initials. They show in A102's title block, not in A101's: they are the sheet's own.
3. Double-click A102's **Project status** field: the box says **on every sheet**. Type `Construction`, Enter, and open
   A101: it shows there too. Double-click **Scale**: it is worked out, not typed.

> **In BimApp this is called…** sheet-specific information ("such as the sheet name and number, designer, and
> reviewer"), typed on the sheet or in the Properties palette. https://example.invalid/removed-link

## 5. Views on the sheets

1. Open **A101**. Drag **Level 0** from the tree onto the sheet: its viewport is placed where you drop it, with a view
   title under it (detail number, name, scale) and an extension line.
2. Open **A102**. **Place view…**: **Level 0** is greyed and says *on sheet A101*; each view goes on one sheet only.
   Pick the section; its box follows the cursor; click to place it.
3. **Place schedule…**, pick the door schedule, click near the upper left. A schedule may go on several sheets.

> **In BimApp this is called…** placing views on sheets: "Each view can be placed on one sheet only." To show a view
> twice, duplicate it. https://example.invalid/removed-link

## 6. The size of a view: its crop

1. On **A101**, click inside the plan's viewport: it is selected; its box shows handles at the corners and edges, one
   in the middle, and one on the title and at the line's end.
2. Drag the upper right corner inwards: the view's crop shrinks; the walls stay where they are on the paper.
3. In the properties type **Crop width** `120` and **Crop height** `80` (paper mm).
4. **Scale** **1:50**: the box doubles about its centre. Back to **1:100**.
5. Drag the middle handle to move the viewport; **Pin** it, try to drag it (it stays), and unpin it.

> **In BimApp this is called…** resizing the crop region ("Drag the blue arrow controls to the desired size.") or Size
> Crop, which sets "the height and width of a crop region in paper space". https://example.invalid/removed-link
> https://example.invalid/removed-link

## 7. The view title and its extension line

1. With the plan's viewport selected, type **Title on sheet** `GROUND FLOOR`. The sheet shows it; the view keeps its
   name **Level 0** in the tree.
2. Drag the handle on the title a little down and right; drag the handle at the line's end to the right: the line
   gets longer.
3. Open **A102**, select the section's viewport and choose **Title only** in the **Type** list: the line goes. Choose
   **No title**: the title goes. Back to **Title with line**.
4. **Edit type**, **Duplicate** (a name, **OK**), set **Show title** to **when multiple viewports**, leave **Give the new type to the selected elements** ticked, **Apply**. A102 has one viewport
   (a schedule on a sheet is not a viewport), so the title hides. Set the section back to **Title with line**.

> **In BimApp this is called…** Title on Sheet ("enter the view title to display on the sheet"), the title's controls
> ("Drag the controls to shorten or lengthen the horizontal line.") and viewport types (Show Title: "Display view
> titles only when a sheet contains multiple views."). https://example.invalid/removed-link
> https://example.invalid/removed-link

## 8. Activate the view on the sheet

1. On **A101**, double-click inside the plan's viewport. The sheet says **Active: Level 0**; the title block and the
   rest go halftone, and the tool strip is the plan's.
2. **Text**, click in the room: a note `Living` (type it in the strip first). The note belongs to the view: open the
   **Level 0** tab and it is there.
3. Double-click outside the viewport (or **Deactivate view**, or Esc): the sheet is back.

> **In BimApp this is called…** Activate View (Modify | Viewports): "BimApp displays the sheet title block and its
> contents in halftone."; to deactivate, double-click outside of the view. https://example.invalid/removed-link

## 9. A revision with a cloud and a tag

1. **Revisions** (top bar): the project has one revision already. Type its **Description** `Permit` and a **Date**.
   **Add revision**: a second row, **Description** `Construction`.
2. Open **Level 0**. **Revision cloud ▸ Rectangle**: click two corners round the left door (Space flips the arcs). The
   cloud gets the latest revision; in its properties choose **Revision** 1.
3. **Tag** and click the cloud: the tag shows 1.
4. **Revisions**: tick **Issued** on row 1. Its row is locked, and the cloud cannot be moved or deleted any more.
5. Open **A101**: its revision table lists revision 1 (its cloud is in the plan's viewport) and **Current revision** in
   the properties is 1. Open **A102**: under **Revisions on sheet** tick 2. Its table lists it; **Current revision** 2.

> **In BimApp this is called…** Sheet Issues/Revisions ("edit the values for the existing (default) revision row"),
> revision clouds ("Press the spacebar while drawing to flip the direction of the arcs") and Issued ("you can no
> longer change information for that revision"). https://example.invalid/removed-link
> https://example.invalid/removed-link https://example.invalid/removed-link

## 10. A sheet list and one PDF

1. In the tree, **New sheet list**: Sheet number and Sheet name, one row per sheet. **Properties…**, add **Drawn by**
   and **Current revision**. **Export TXT**.
2. On a sheet, **PDF…**: **Check all**, **One file**, **Export PDF**. Each page is A3, the plan at 1:100 on the paper.

The tool's own sheet list and PDF pass the mirror task's checker (the check page, lesson 14).
