---
lesson: 14-sheets
kind: reference
lang: en
title: "Sheets, title blocks, viewports, revisions: reference"
objectives: [K18.a, K18.b]
terms: [sheet, title-block, viewport, view-title, revision, revision-cloud, sheet-list, project-information]
minutes: 10
---

# Sheets, title blocks, viewports, revisions: reference

| In the tool | What it is |
|---|---|
| Sheet | number (unique), name, the sheet fields, Appears in sheet list, Revisions on sheet; its paper is its title block's |
| Title block | our family of title blocks, one type per paper (A0–A4 landscape, A4 portrait); a plain border without fields |
| Sheet fields | Sheet number, Sheet name, Drawn by, Checked by, Designed by, Approved by, Sheet issue date; Scale and Current revision worked out |
| Project fields | Project name, Project number, Client name, Project address, Project status, Project issue date, Building name, Author, Organisation name, Organisation description |
| Viewport | a view placed on a sheet: one sheet per view; schedules on many sheets (not viewports) |
| Size | the view's crop (handles, or width and height in paper mm) and its scale |
| View title | detail number, Title on sheet (or the view's name), scale; extension line |
| Viewport type | Title (standard / none), Show title (yes / no / when multiple viewports), Extension line, Line weight, Colour, Line pattern |
| Edit view in place | edit the view from the sheet; the rest halftone |
| Revision | Sequence (the order), Numbering (numeric / alphanumeric / none), Date, Description, Issued, Issued to, Issued by, Show |
| Revision cloud | arcs round a sketched loop; in 2D views and on sheets; one revision each |
| Revision tag | shows the cloud's revision number (per project; per sheet on sheets when so set) |
| Revision table | in the title block: revisions of the clouds on the sheet and those ticked |
| Sheet list | a schedule of the sheets |
| PDF | one file, or one per sheet named number-name; each page the title block's paper, true scale |

Refusals (with the tool's message): a used sheet number; a view already on a sheet; a 3D view on a sheet (not yet in
the tool); a second title block; an issued revision changed, deleted or given to a new cloud; the last
revision deleted; a cloud in a 3D view.

More of the tool's rules:

- A dependent view can be placed on a sheet: dependents exist to split a large view into parts, each on its own sheet.
- A revision cloud may be drawn on the sheet itself; the sheet's revision table lists a revision whose cloud is in a
  view on the sheet or on the sheet.
- A viewport is moved as a whole; there is no panning of the view inside its viewport, and a changed crop keeps the
  model where it is on the paper.
