---
lesson: 14-sheets
kind: reference
lang: en
title: "Sheets, title blocks, viewports, revisions: reference"
objectives: [3.6.a, 3.6.b]
minutes: 10
---

# Sheets, title blocks, viewports, revisions: reference

| In the tool | What it is | In BimApp (sources.md) |
|---|---|---|
| Sheet | number (unique), name, the sheet fields, Appears in sheet list, Revisions on sheet; its paper is its title block's | Sheet (A301, A303) |
| Title block | our family of title blocks, one type per paper (A0–A4 landscape, A4 portrait); a plain border without fields | title block family (A304, A305) |
| Sheet fields | Sheet number, Sheet name, Drawn by, Checked by, Designed by, Approved by, Sheet issue date; Scale and Current revision worked out | Sheet Instance Properties (A303) |
| Project fields | Project name, Project number, Client name, Project address, Project status, Project issue date, Building name, Author, Organisation name, Organisation description | Project Information (A308) |
| Viewport | a view placed on a sheet: one sheet per view; schedules on many sheets (not viewports) | viewport (A301, A311, A312, A314) |
| Size | the view's crop (handles, or width and height in paper mm) and its scale | crop region (A316, A317) |
| View title | detail number, Title on sheet (or the view's name), scale; extension line | view title (A318, A319) |
| Viewport type | Title (standard / none), Show title (yes / no / when multiple viewports), Extension line, Line weight, Colour, Line pattern | viewport type (A320, A321) |
| Activate view | edit the view from the sheet; the rest halftone | Activate View (A315) |
| Revision | Sequence (the order), Numbering (numeric / alphanumeric / none), Date, Description, Issued, Issued to, Issued by, Show | Sheet Issues/Revisions (A325–A329) |
| Revision cloud | arcs round a sketched loop; in 2D views and on sheets; one revision each | revision cloud (A330, A331) |
| Revision tag | shows the cloud's revision number (per project; per sheet on sheets when so set) | revision tag (A332) |
| Revision table | in the title block: revisions of the clouds on the sheet and those ticked | revision schedule (A333, A334) |
| Sheet list | a schedule of the sheets | sheet list (A322, A323) |
| PDF | one file, or one per sheet named number-name; each page the title block's paper, true scale | PDF export (A335, A336) |

Refusals (with the tool's message): a used sheet number; a view already on a sheet; a 3D view on a sheet (not yet in
the tool; BimApp can, A311); a second title block; an issued revision changed, deleted or given to a new cloud; the last
revision deleted; a cloud in a 3D view.

BimApp, verified on 2026-12-29 (sources.md A340–A345):

- A dependent view can be placed on a sheet, here as in BimApp: dependents exist to "crop the view into smaller segments
  so you can place them on sheets." (A345).
- A revision cloud may be drawn on the sheet itself, here as in BimApp: "Add a revision cloud to the sheet."; the
  revision is listed "if the revision cloud is placed in the view, or on the sheet." (A342).
- *Pan Active View* moves a view inside its viewport: "Pan the view within its viewport"; "The crop region for the view
  does not move." (A343). Not in this tool: here a viewport is moved as a whole, and a changed crop keeps the model
  where it is on the paper.
- Viewport types in BimApp also have *Preserve Title Position*: "Preserves overrides to the viewport title size and
  position when changed to another view."; "The default state is Un-checked" (A344). Not in this tool.
