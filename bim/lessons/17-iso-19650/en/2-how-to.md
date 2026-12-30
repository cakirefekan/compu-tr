---
lesson: 17-iso-19650
kind: how-to
lang: en
title: "Sheet states and the journal: how to…"
objectives: [K20.a, K20.b, K20.c]
terms: [information-container, common-data-environment, work-in-progress, shared, published, archive, sheet, lead-appointed-party, appointing-party]
minutes: 10
tool: bim.compu.tr
---

# Sheet states and the journal: how to…

The tool's part is a light practice of the common data environment idea (an introduction, not the standard). The
last two recipes need no tool.

## …see a sheet's state

Open the sheet with nothing selected: **Information container state** in the properties. Or open **Sheet states**:
every sheet with its state.

## …open the Sheet states dialog

- **State and journal…** in a sheet's properties, or
- **All** (0) › **Sheets and revisions** › **Sheet states**, or
- Ctrl K and type `WIP`, `CDE` or `archive`.

It needs a sheet: with none, the tool says to make one first.

## …move a sheet

1. Type the move's **Date** (year-month-day, `2027-01-04`) and a **Note** (why, for whom; at most 200 characters).
2. Click the move on the sheet's row: **Share**, **Publish** or **Back to work in progress**. Only the moves allowed
   from the sheet's state are shown.

| From | Moves offered |
|---|---|
| **Work in progress** | **Share** |
| **Shared** | **Back to work in progress**, **Publish** |
| **Published** | **Back to work in progress** (the next round of work) |

A move without a note, or with a date that is not a real day, is refused and changes nothing.

## …keep the copy you shared or published

Right after the move: **File menu** › **Download sheets as PDF…**, tick the sheet, **Download PDF**. The sheet stays
editable in every state; the PDF is the fixed copy of that moment.

## …read the journal

Under the table: **Archive: the journal of moves**, the newest entry at the top. Each entry: its number, the date, the
sheet's number and name at that moment, the move and the note. The journal is saved in the project file.

## …tell who writes which requirement (no tool)

Write the four kinds of requirement in a column, and next to each the party who writes it:

| Requirement | Written by | For |
|---|---|---|
| OIR | appointing party | the organisation's own needs |
| AIR | appointing party | the assets it owns or runs |
| PIR | appointing party | the project's key decisions (one set per project) |
| EIR | appointing party, for each lead appointed party; a lead appointed party, for each of its appointed parties | one appointment's information exchanges |

## …check a statement about ISO 19650 (no tool)

1. Is it about a part's number, year or title? Compare it with the ISO committee's catalogue
   (https://committee.iso.org/committee/49180/x/catalogue/), which lists the parts and their state.
2. Is it a status code, a revision code or a naming rule? In the UK guidance these come from the UK's national annex
   to part 2: national practice, which this lesson does not teach.
3. Anything else: the standard's own text is sold by ISO and national standards bodies; national guidance explains
   it. Note which edition the statement means.
