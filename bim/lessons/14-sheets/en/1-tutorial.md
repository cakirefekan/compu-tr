---
lesson: 14-sheets
kind: tutorial
lang: en
title: "Two sheets: views placed and adjusted, a title block filled in, a revision, one PDF"
objectives: [K18.a, K18.b]
terms: [sheet, title-block, viewport, view-title, revision, revision-cloud, sheet-list, project-information]
minutes: 50
tool: bim.compu.tr
---

# Two sheets: views placed and adjusted, a title block filled in, a revision, one PDF

In this lesson you put a small house on two A3 sheets. On the first sheet goes the ground floor plan, made the right
size with its crop, with its own title; on the second a section and the door schedule. You fill in the title block,
once for the whole project and once for each sheet, add a revision with a cloud, make a sheet list and export both
sheets as one PDF.

Keep to the numbers, names and values: at the end the lesson file check (step 10) reads the sheet list and the PDF.

You need: a browser tab with bim.compu.tr. Time: about 50 minutes.

## 1. A house, a section, a door schedule

1. **File menu** › **New project**; then **File menu** › **Project information…**: **Project name** `L14 Sheets`, **OK**.
2. In the **Level 0** plan: **Wall ▸ Rectangle**; click (0, 0), then (1000, 600). **Door**: one on the lower wall at
   x ≈ 300, one at x ≈ 700.
3. **Section**: click (500, -200), then (500, 800): a section across the house. It opens in its own tab; go back to the **Level 0** tab.
4. In the Project panel, **Schedules** › **New schedule…**, **Category** **Door**, **OK**. Close its panel.

## 2. Project information: once for every sheet

**File menu** › **Project information…**. Type **Client name** `Ege Yapı`, **Project number** `2026-14`, **Project
address** `İzmir`; **OK**. These values belong to the project, not to a sheet: every title block shows the same.

## 3. Two sheets

1. **New sheet** (on the left rail of the **Sheets and schedules** work). Keep **A3 landscape** in the **Title block** list and set **View to put on it** to **None (Place view… later)**. **Sheet number** `A101`,
   **Sheet name** `Ground floor plan`; **Make**. The sheet opens in a tab: the paper with the title block, and in its
   right column the client, the project number and the address you typed.
2. **New sheet** again: **A3 landscape**, **None (Place view… later)**, `A102`, `Section and doors`, **Make**. In the Project panel, **Sheets** lists
   both.

## 4. Sheet information: on the sheet or in the properties

1. Open **A101**. Double-click the **Drawn by** field in the title block: a box opens in place. Type `L14-A`, Enter.
2. Open **A102**. With nothing selected the properties show the sheet: **Drawn by** `L14-B`, **Checked by** your
   initials. They show in A102's title block, not in A101's: they are the sheet's own.
3. Double-click A102's **Project status** field: the box says **on every sheet**. Type `Construction`, Enter, and open
   A101: it shows there too. Double-click **Scale**: it is worked out, not typed.

## 5. Views on the sheets

1. Open **A101**. Drag **Level 0** from the Project panel onto the sheet: its viewport is placed where you drop it, with a view
   title under it (detail number, name, scale) and an extension line.
2. Open **A102**. **Place view…**: **Level 0** is greyed and says *on sheet A101*; each view goes on one sheet only.
   Pick the section; its box follows the cursor; click to place it.
3. **Place schedule…**, pick the door schedule, click near the upper left. A schedule may go on several sheets.

## 6. The size of a view: its crop

1. On **A101**, click inside the plan's viewport: it is selected; its box shows handles at the corners and edges, one
   in the middle, and one on the title and at the line's end.
2. Drag the upper right corner inwards: the view's crop shrinks; the walls stay where they are on the paper.
3. In the properties type **Crop width** `120` and **Crop height** `80` (paper mm).
4. **Scale** **1:50**: the box doubles about its centre. Back to **1:100**.
5. Drag the middle handle to move the viewport; **Pin** it, try to drag it (it stays), and unpin it.

## 7. The view title and its extension line

1. With the plan's viewport selected, type **Title on sheet** `GROUND FLOOR`. The sheet shows it; the view keeps its
   name **Level 0** in the Project panel.
2. Drag the handle on the title a little down and right; drag the handle at the line's end to the right: the line
   gets longer.
3. Open **A102**, select the section's viewport and choose **Title only** in the **Type** list: the line goes. Choose
   **No title**: the title goes. Back to **Title with line**.
4. **Edit type…**, **Duplicate** (a name, **OK**), set **Show title** to **when multiple viewports**, leave **Give the new type to the selected elements** ticked, **Apply**. A102 has one viewport
   (a schedule on a sheet is not a viewport), so the title hides. Set the section back to **Title with line**.

## 8. Edit the view in place on the sheet

1. On **A101**, double-click inside the plan's viewport. The sheet says **Editing in place: Level 0**; the title block and the
   rest go halftone, and the left rail is the plan's; **Finish editing** stands beside the view chip.
2. Switch to the **Notes and dimensions** work at the top (2), **Text**, click in the room: a note `Living` (type it in the tool options first). The note belongs to the view: open the
   **Level 0** tab and it is there.
3. Double-click outside the viewport (or **Finish editing**, or Esc): the sheet is back.

## 9. A revision with a cloud and a tag

1. **File menu** › **Revisions…**: the project has one revision already. Type its **Description** `Permit` and a **Date**.
   **Add revision**: a second row, **Description** `Construction`.
2. Open **Level 0**. **All** (0) › **Sheets and revisions** › **Revision cloud**, in the tool options **Revision cloud ▸ Rectangle**: click two corners round the left door (Space flips the arcs). The
   cloud gets the latest revision; in its properties choose **Revision** 1.
3. **Tag** and click the cloud: the tag shows 1.
4. **Revisions**: tick **Issued** on row 1. Its row is locked, and the cloud cannot be moved or deleted any more.
5. Open **A101**: its revision table lists revision 1 (its cloud is in the plan's viewport) and **Current revision** in
   the properties is 1. Open **A102**: under **Revisions on sheet** tick 2. Its table lists it; **Current revision** 2.

## 10. A sheet list and one PDF

1. In the Project panel, **New sheet list**: Sheet number and Sheet name, one row per sheet. **Edit schedule…**, add **Drawn by**
   and **Current revision**. **Export TXT**.
2. On a sheet, **Download PDF** on the left rail: **Check all**, **One file**, **Download PDF**. Each page is A3, the plan at 1:100 on the paper.

3. Open the lesson file check (`app/check/?lesson=14`) and drop the text file, then the PDF, on it. It reads the sheet
   numbers and names, Drawn by on each sheet and the current revisions, and counts the PDF's pages and their paper. A
   red line says what to look at again; the files do not leave your computer.
