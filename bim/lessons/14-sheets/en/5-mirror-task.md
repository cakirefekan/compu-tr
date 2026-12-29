---
lesson: 14-sheets
kind: mirror-task
lang: en
title: "Mirror task: two sheets in BimApp, a sheet list as text and the sheets as one PDF"
objectives: [3.6.a, 3.6.b]
minutes: 50
tool: BimApp
export: [txt, pdf]
check: [auto, auto]
checker: bim/public/app/check/checks-p2b.js (MIRROR_14; expect.json)
---

# Mirror task: two sheets in BimApp, a sheet list as text and the sheets as one PDF

Make the two sheets of the tutorial (1-tutorial.md) in real BimApp, fill in their title blocks, place and adjust the
views, add a revision, then export the sheet list as delimited text and both sheets as one PDF. The tool's checker
reads both files; the rest you check yourself against the PDF with the list at the end.

Each step says what to do and how BimApp behaves, with Vendor help page (BimApp 2026 help, opened on 29 December
2026; sources.md). This lesson is independent of Vendor; BimApp is a trademark of Vendor. Without BimApp, skip this
task; the questions are answered without the software.

## The target

| | |
|---|---|
| Model | any small building with a floor plan, a section and a few doors (the tutorial's house will do) |
| Project Information | Client Name `Ege Yapı`, Project Number `2026-14`, Project Address `İzmir` |
| Sheet A101 | Sheet Name `Ground floor plan` (or `Zemin kat planı`), Drawn By `L14-A`; the ground floor plan, its crop made smaller, Title on Sheet `GROUND FLOOR` |
| Sheet A102 | Sheet Name `Section and doors` (or `Kesit ve kapılar`), Drawn By `L14-B`; the section with a viewport type without an extension line; the door schedule |
| Revisions | 1 `Permit` (issued; a cloud and its tag in the ground floor plan, inside A101's viewport); 2 `Construction` (ticked for A102 in Revisions on Sheets) |
| Title blocks | any A3 title block with sheet number, name, Drawn By and a revision schedule |

## Steps

1. **Project information.** Manage tab › Settings › Project Information: Client Name, Project Number, Project Address.
   "Project-specific information is data that remains the same on all sheets of a project." (A307, A308)
2. **Sheets.** View tab › Sheet Composition › Sheet; pick an A3 title block; number A101 and its name; again for A102.
   (A302) Drawn By both ways (A303, A309): on A101 "Click on the placeholder text for sheet-specific information in
   the title block" and type `L14-A`; on A102 change Drawn By "On the Properties palette for the sheet" to `L14-B`.
3. **Views.** Drag the ground floor plan from the Project Browser onto A101. Put the section on A102 the other way:
   View tab › Sheet Composition › Place View; "In the Views dialog, select a view, and click Add View to Sheet", then
   click to place it. Try to drag the plan onto A102 as well: "Each view can be placed on one sheet only." (A311) Drag the door schedule onto A102. (A312)
4. **Size.** Select the plan's viewport; drag the crop region's controls so that the view shows only the house (A316),
   or Size Crop (A317).
5. **Title.** Title on Sheet `GROUND FLOOR` in the plan view's properties; drag the title and its line. (A319) For
   the section, a viewport type whose Show Extension Line is off (duplicate one in Type Properties). (A321)
6. **Activate.** Select the plan's viewport, Modify | Viewports › Activate View, add a text note `Living` in the
   room, then double-click outside of the view. (A315)
7. **Revisions.** View tab › Sheet Composition › Sheet Issues/Revisions: edit the existing row (`Permit`), Add a
   second (`Construction`). (A325) In the plan, Annotate tab › Detail › Revision Cloud round a door; set its
   Revision to 1 (A330, A331); Annotate tab › Tag › Tag By Category on it (A332). Then tick Issued for revision 1. (A328)
   On A102, Revisions on Sheets › Edit: tick revision 2. (A334)
8. **Sheet list.** View tab › Create › Schedules › Sheet List (A322), fields Sheet Number, Sheet Name, Drawn By,
   Current Revision. "A sheet list is a schedule of the sheets in a project." (A340), so it is exported as any
   schedule: open it, File tab › Export › Reports › Schedule (A218): one header row, tab delimiter. Save as
   `L14-sheets.txt`.
9. **PDF.** File tab › Export › PDF; select both sheets; "Combine selected views and sheets into a single PDF file"
   (A335). The export setup "controls the Size, Orientation, Appearance, Output Processing, naming rules, and Options"
   (A335): A3, landscape. A zoom percentage is documented for Print Setup (A337), not on the PDF export page: if your
   setup offers a zoom, choose 100 %. Save as `L14-sheets.pdf`.

## What the checker looks at

Open the check page (bim.compu.tr/app/check/?lesson=14) or run `node bim/lessons/14-sheets/check.mjs <file>` for
each file.

- **L14-sheets.txt** (errors): both rows found by their numbers A101 and A102; their names; their Drawn By values.
  Warnings: a Current Revision column (1 for A101, 2 for A102), headings found by their words.
- **L14-sheets.pdf**: two pages (an error otherwise); each page A3 landscape, 420 × 297 mm ± 2 mm (a warning: the page
  size BimApp writes for a title block is UNVERIFIED, sources.md D). Zoom 100 % in printing keeps the views' scales
  (A341: "print the views using the scales listed in the view properties.", from a
  help video recorded in BimApp 2017); whether the PDF export setup has a zoom stays unverified.

## Self-check list (against the PDF)

- [ ] The plan's view shows only the house (its crop made smaller), at 1:100.
- [ ] The plan's title reads GROUND FLOOR; its extension line is longer than the title.
- [ ] The section's title has no extension line.
- [ ] The note `Living` is in the room on A101.
- [ ] A101's title block reads `L14-A` under Drawn By (typed on the sheet), A102's `L14-B` (typed in the properties).
- [ ] Client, project number and address are the same on both sheets.
- [ ] A cloud and a tag reading 1 are on the plan; A101's revision schedule lists `Permit`.
- [ ] A102's revision schedule lists `Construction`.
