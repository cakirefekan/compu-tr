---
lesson: 11-text-tags
kind: mirror-task
lang: en
title: "Mirror task: notes, tags and numbers in BimApp, then a PDF and two schedule files"
objectives: [3.1.a, 3.1.b, 3.1.c, 3.1.d, 3.1.e, 3.2.a, 3.2.b, 3.2.c, 3.2.d]
minutes: 50
tool: BimApp
export: [pdf, txt]
check: [self, auto]
checker: bim/public/app/check/checks-p2a-b.js (MIRROR_11; expect.json)
---

# Mirror task: notes, tags and numbers in BimApp, then a PDF and two schedule files

Build the office of the tutorial (1-tutorial.md) in real BimApp, write its notes, tag its doors and rooms, and type the
door and room numbers into the tags. Then export the plan as a PDF (you check it with the list below) and two schedules
as delimited text (the tool's checker reads them).

Each step says what to do and how BimApp behaves, with Vendor help page (BimApp 2026 help, opened on 28 December
2026; sources.md). This lesson is independent of Vendor; BimApp is a trademark of Vendor. Without BimApp, skip this
task; the questions are answered without the software.

## The target

| | |
|---|---|
| Walls | a 10 × 6 m box on its centre lines, and one interior wall 6 m from the left wall, splitting it |
| Doors | three: in the lower wall of the left room (`D-01`), in the interior wall (`D-02`), in the lower wall of the right room (`D-03`) |
| Rooms | left: number `101`, name `Office`; right: number `102`, name `Store` |
| Notes | a wrapping general note; two notes with leaders to the outer doors (one segment, two segments); one text type `L11-NOTE 3.5` |
| Model text | `OFFICE` on the lower wall of the office |
| Tags | a door tag on each door, a room tag in each room |
| Exports | the floor plan as `L11-<your name>.pdf`; `L11-doors-<your name>.txt` (Mark); `L11-rooms-<your name>.txt` (Number, Name) |

## Steps

1. **The model.** A metric template. Draw the box and the interior wall, then the three doors (any single door type),
   in the order `D-01`, `D-02`, `D-03` above. Select each door: its *Mark* is 1, 2, 3, because BimApp "enumerates
   instances within a category by increasing the value by 1".
   Door Instance Properties: https://example.invalid/removed-link

2. **Rooms, not tagged yet.** Place a room in each part with the *Tag on Placement* option off; name them `Office`
   and `Store`. You tag them in step 8.
   Room Tags: https://example.invalid/removed-link

3. **A general note that wraps (3.1.a).** In the floor plan: Annotate tab › *Text*, leader *No Leader*. Click and
   drag a box above the plan and type `All dimensions in cm. Check on site before ordering doors.` "The text box
   specifies the width of the text note". Select it and drag a control on its box to make it narrower: the lines wrap
   again. Use the rotate control to turn it a quarter turn, then back.
   Add a Text Note: https://example.invalid/removed-link
   Edit a Text Note: https://example.invalid/removed-link

4. **Two notes with leaders (3.1.d).** *Text* again, *One Segment* leader: click on the door `D-01`, draw the leader,
   click once to place a non-wrapping note, type `Main entrance`. Then *Two Segments*: click on the door `D-03`, click
   the elbow, click the note's place, type `Store entrance`. Select the first note and, on the *Leader* panel, try
   another attachment point (left middle, right bottom).
   Add a Text Note: https://example.invalid/removed-link

5. **A text type of your own (3.1.c), assigned (3.1.b).** Select `Main entrance`. *Edit Type*, *Duplicate*, name
   `L11-NOTE 3.5`, *OK* (the copy is now that note's type). Set *Text Size* to 3.5 mm and *Text Font* to another font.
   *OK*. Then select `Store entrance` and choose `L11-NOTE 3.5` in the *Type Selector*: it takes the new size and font.
   Text Note Type Properties: https://example.invalid/removed-link
   Create a New Family Type in a Project: https://example.invalid/removed-link
   Properties Palette: https://example.invalid/removed-link

6. **Alignment (3.1.e).** Select `Main entrance`. In the Properties palette set *Horizontal Align* to *Center* and
   *Vertical Align* to *Bottom* (or use the *Paragraph* panel's buttons). Watch the text move round its point.
   Text Note Instance Properties: https://example.invalid/removed-link

7. **Model text (3.1.a).** Set the work plane where the text should be (the page's first step), then Architecture tab
   › Model panel › *Model Text*; type `OFFICE` in the *Edit Text* dialog, *OK*, and click to place it at the lower wall
   of the office. Look at it in a 3D view.
   Add Model Text: https://example.invalid/removed-link
   Model Text: https://example.invalid/removed-link

8. **Tags (3.2.a, 3.2.b, 3.2.c).** Annotate tab › Tag panel › *Tag by Category*; *Horizontal*, *Leader* on, *Attached
   End*; highlight the door `D-01` and click (if no door tag is loaded, BimApp asks you to load one: "load the necessary
   tags for elements that need a tag"). Then *Tag All*: *All objects in current view*, the door tag category, *OK*: the
   two other doors get tags. Last, Architecture tab › Room & Area › *Tag Room*: "Click in a room to place the room tag",
   once in each room.
   Tag by Category: https://example.invalid/removed-link
   Tag All Not Tagged: https://example.invalid/removed-link
   Tag a Room: https://example.invalid/removed-link

9. **Numbers in the tags (3.2.d).** Select the tag of the first door; "the tag becomes a control when selected. Click
   the selected tag" and type `D-01`. Then `D-02`, `D-03`. Select the room tag of the office and type `101` into its
   number; the store's: `102`. Select a door and a room: their *Mark* and *Number* changed. If clicking a tag does not
   let you type, its label is not editable: change the value in the Properties palette instead, and note it in your
   self-check (sources.md D).
   About Tag Labels: https://example.invalid/removed-link
   About Door Tags: https://example.invalid/removed-link

10. **Export the plan as PDF.** With the floor plan active: File tab › Export › *PDF Export*, *Current Window*, name
    `L11-<your name>.pdf`.
    Export a PDF File: https://example.invalid/removed-link

11. **Two schedules, exported as text.** View tab › Create › Schedules › *Schedule/Quantities*; "Select a component
    from the category list": doors, *Schedule building components*, *OK*; on the *Fields* tab add *Mark*. Name it
    `L11 Doors`. Make a second one for rooms with *Number* and *Name*, named `L11 Rooms`. Open each schedule and
    File tab › Export › Reports › *Schedule*; *Export column headers*: *One row*; *Field delimiter*: tab; *Text
    qualifier*: double quote. Lesson 13 teaches schedules properly.
    Create a Schedule or Quantity: https://example.invalid/removed-link
    Select Fields for a Schedule: https://example.invalid/removed-link
    Export a Schedule: https://example.invalid/removed-link

12. **Check the schedules.** Open the tool's check page (`app/check/?lesson=11` on bim.compu.tr) and drop each text
    file in turn; or, in the repository, `node bim/lessons/11-text-tags/check.mjs L11-doors-yourname.txt en` (and the
    rooms file). The files do not leave your computer. Warnings (!) do not stop you passing.

13. **Check the PDF yourself** with the list below.

## Self-check list for the PDF

Tick each line by looking at the PDF (BimApp PDF is not read by the checker: whether it keeps text as text was not
confirmed on a page, behaviour-map.md §24).

| # | Objective | In the PDF |
|---|---|---|
| 1 | 3.1.a | the general note is in a box narrower than the plan and wraps onto two or more lines |
| 2 | 3.1.a | `OFFICE` (model text) shows at the office's lower wall |
| 3 | 3.1.b | `Store entrance` has the same letters as `Main entrance` (one type) |
| 4 | 3.1.c | those two notes are bigger than the general note, in another font |
| 5 | 3.1.d | `Main entrance` has a straight leader to `D-01`; `Store entrance` a leader with an elbow to `D-03` |
| 6 | 3.1.e | `Main entrance` is centred over its point (its leader starts from the place you chose) |
| 7 | 3.2.a, 3.2.b | each of the three doors has one tag, and no door has two |
| 8 | 3.2.c | each room has one room tag |
| 9 | 3.2.d | the door tags read `D-01`, `D-02`, `D-03`; the room tags read `101` and `102` |

## What the checker looks at (the two text files)

| Check | To pass | Most likely reason if not |
|---|---|---|
| File | the file is told apart as the door or the room schedule by its headings | another schedule exported |
| Read | a heading row and rows, in tab-, semicolon-, comma- or space-delimited text | exported as something else |
| Columns | door schedule: *Mark*; room schedule: *Number* and *Name* | the field not added |
| Headings (warning) | the headings found by their words | headers not exported (*One row*) |
| Rows | doors: exactly `D-01`, `D-02`, `D-03`; rooms: `101` and `102` | a number not typed into its tag; a door drawn twice |
| Values | room `101` is `Office` (or `Ofis`), `102` is `Store` (or `Depo`) | names swapped |
| Skipped rows (warning) | none | a title or group header row in the file |
