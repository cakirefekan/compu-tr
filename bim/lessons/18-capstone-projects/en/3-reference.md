---
lesson: 18-capstone-projects
kind: reference
lang: en
title: "Capstone projects: the four briefs, the deliverables and what the check reads"
objectives: [K21.a, K21.b, K21.c]
terms: [room, mark, schedule, sheet, revision, revision-cloud, ifc]
minutes: 40
---

# Capstone projects: the four briefs, the deliverables and what the check reads

Four briefs of rising difficulty. Each has a site and area brief, a plain requirement list, an information
requirements page in the spirit of lesson 17 (our own words: an introduction, not the standard), the deliverables and
the change history it asks for. Every value below is the one the tool's capstone check reads
(bim/public/app/check/checks-capstone.js, BRIEFS). Names given in two languages are both accepted. Clients, addresses
and people in the briefs are made up.

The requirement lists use the tool's own checks. Machine-readable information requirements (IDS, a computer-
interpretable standard from buildingSMART) come with level 2 and are not built yet.

## Project 1: a single-storey house (brief 18.1)

**Site and area.** A flat plot of 14 × 20 m with its long side to the street. A house for two people of about
80 m² gross, one storey, a living room, a bedroom and a bathroom. The rooms' total area is between 50 and 90 m².

**Requirements.**

| What | Required |
|---|---|
| Levels | at 0 cm `Zemin kat` / `Ground floor`; at 300 cm `Çatı` / `Roof` |
| Walls | at least 6; at least 4 of the wall type `B1-DIS` (a duplicate of an exterior wall type) |
| Floors, roofs | at least 1 floor, at least 1 roof |
| Rooms | at least 3, each with a name of its own and a number, enclosed, with an area; total 50–90 m² |
| Required rooms | `01` `Salon` / `Living room` ≥ 20 m²; `02` `Yatak odası` / `Bedroom` ≥ 9 m²; `03` `Banyo` / `Bathroom` ≥ 3 m² |
| Doors, windows | at least 3 doors and 3 windows, every one with a mark of its own (none empty, none repeated) |
| Model | no errors (warnings allowed) |
| Schedules | a door schedule with Mark and Family and type; a room schedule with Number, Name, Area |
| Sheets | at least 2: `A101` with the plan of the level at 0 cm; `A102` with a section or an elevation; Drawn by filled on every sheet |
| Project information | Project number `B1-2027`; Client name and Project address filled |

**Information requirements page.**

| Question | Answer in this brief |
|---|---|
| Who asks | the client (the appointing party of lesson 17), for a first look at the design |
| For what | to agree the rooms and their sizes before the design goes on |
| Which information | levels, walls, rooms with names, numbers and areas, doors and windows with marks; no furniture, no structure |
| How much | no more and no less than the table above: a plan and a section, two schedules |
| When | at the end of the work, with one dated revision |
| In what form | the project file, IFC4, the sheets as PDF, the schedules as text |

**Change history.** At least 1 revision with a description and a date (YYYY-MM-DD); at least 1 interim save.

## Project 2: a two-storey house with a stair and a sheet set (brief 18.2)

**Site and area.** A plot of 12 × 24 m in a row of houses (taken as level: the tool has no terrain). A family house of about 150 m² gross on two
storeys, a straight stair inside, the living spaces on the ground floor and the bedrooms upstairs.

**Requirements.**

| What | Required |
|---|---|
| Levels | at 0 cm `Zemin kat` / `Ground floor`; at 300 cm `1. kat` / `First floor`; at 600 cm `Çatı` / `Roof` |
| Walls | at least 10; at least 8 of the wall type `B2-DIS` |
| Floors, roofs, stairs | at least 2 floors, 1 roof, 1 stair and 1 railing |
| Rooms | at least 6, at least 3 on each storey; numbered by the storey rule: three digits, the first the storey's index (`0..` on the ground floor, `1..` on the first) |
| Required rooms | `001` `Salon` / `Living room` ≥ 18 m²; `002` `Mutfak` / `Kitchen` ≥ 6 m²; `101` `Yatak odası 1` / `Bedroom 1` ≥ 10 m²; `102` `Yatak odası 2` / `Bedroom 2` ≥ 8 m²; `103` `Banyo` / `Bathroom` ≥ 3 m² |
| Doors, windows | at least 5 doors and 6 windows, marks of their own |
| Model | no errors |
| Schedules | door and window schedules with Mark and Family and type; a room schedule with Number, Name, Area, Level, placed on a sheet |
| Sheets | at least 4: `A101` plan of the level at 0 cm; `A102` plan of the level at 300 cm; `A201` a section; `A202` an elevation; Drawn by and Checked by filled on every sheet |
| Project information | Project number `B2-2027`; Client name and Project address filled |

**Information requirements page.**

| Question | Answer in this brief |
|---|---|
| Who asks | the client, and a builder who will price the house |
| For what | to agree the layout of both storeys and to count doors and windows for a first price |
| Which information | as in Project 1, and the stair with its railing; door and window schedules the builder can read |
| How much | plans of both storeys, a section, an elevation; three schedules |
| When | one issued revision for the client, then one more change, clouded |
| In what form | the project file, IFC4, the sheets as one PDF, the schedules as text |

**Change history.** At least 2 revisions with a description and a date, at least 1 of them issued; at least 1 revision
cloud; at least 1 sheet moved to shared in **Sheet states** (lesson 17); at least 2 interim saves.

## Project 3: a small three-storey office block, with information requirements (brief 18.3)

**Site and area.** A corner plot of 30 × 20 m. A small office block of about 700 m² gross on three storeys of 350 cm,
two straight stairs, offices and a meeting room, an accessible entrance.

**Requirements.**

| What | Required |
|---|---|
| Levels | at 0 cm `Zemin kat` / `Ground floor`; at 350 cm `1. kat` / `First floor`; at 700 cm `2. kat` / `Second floor`; at 1050 cm `Çatı` / `Roof` |
| Walls | at least 18; at least 12 of the wall type `B3-DIS` |
| Floors, roofs, stairs | at least 3 floors, 1 roof, 2 stairs and 2 railings |
| Rooms | at least 12, at least 4 on each storey, numbered by the storey rule |
| Required rooms | `001` `Giriş holü` / `Entrance hall` ≥ 15 m²; `101` `Ofis` / `Office` ≥ 15 m²; `201` `Toplantı odası` / `Meeting room` ≥ 15 m² |
| Doors, windows | at least 12 doors and 18 windows, marks of their own |
| Door types | Fire rating filled on every door type in use, with the brief's labels `FR-1` (doors to the outside and to the stairs) and `FR-2` (the others); at least 1 door of a type whose Accessible is ticked |
| Model | no errors |
| Schedules | a door schedule with Mark, Family and type, Fire rating; a window schedule with Mark and Family and type; a room schedule with Number, Name, Area, Level, placed on a sheet; a sheet list with Sheet number, Sheet name, Current revision, placed on a sheet |
| Sheets | at least 6: `A001` with the sheet list on it; `A101`, `A102`, `A103` plans of the levels at 0, 350 and 700 cm; `A201` a section; `A301` an elevation; Drawn by, Checked by and Sheet issue date filled on every sheet |
| Project information | Project number `B3-2027`; Client name, Project address, Project status and Building name filled |

`FR-1` and `FR-2` are the brief's own labels for two kinds of door, not a fire classification of any code. The check
holds that every door type in use carries one of the two labels (`doors:fireRating:labels`); which door gets which is
judged by the reviewer.

**Information requirements page.** Project 3 writes it as a table of information requirements, one row per piece of
information, in the spirit of lesson 17 (exchange information requirements for one delivery, in our own words):

| Information | Purpose | Who uses it | Level of information need (no more, no less) | When | Form |
|---|---|---|---|---|---|
| storeys and their names | to file every element on a storey | everyone | the four names and elevations above | first delivery | project file, IFC4 |
| rooms with number, name, area | to let the offices and agree areas | the client | every room enclosed; areas from the model | first delivery | room schedule (text, on a sheet), IFC4 |
| doors with mark, type, fire rating | to price doors and agree the fire labels | the builder | mark, family and type, the brief's label | each issued revision | door schedule (text), IFC4 |
| windows with mark, type | to price windows | the builder | mark, family and type | each issued revision | window schedule (text), IFC4 |
| the sheet set | to review and approve the drawings | the client | the six sheets above, each with its current revision | each issued revision | one PDF; sheet list on `A001` |
| the change history | to know what changed and when | everyone | dated revisions, the journal of sheet moves, interim saves | each issued revision | project file |

**Change history.** At least 3 revisions with a description and a date, at least 2 of them issued; at least 1 revision
cloud; at least 3 entries in the journal, at least 1 sheet shared and 1 published; at least 3 interim saves.

## Project 4 (optional): a free brief (brief 18.4)

You write the brief: a building you know (your school, a library, a small workshop), with the four parts above. Use
the template below. The tool's check holds the floor every capstone keeps; whether your own list is met is judged by
the reviewer (rubric criterion "brief"). The floor is at least brief 1's counts where both have one; a roof is not
asked, since a free brief may be an interior.

| What the check holds for every free brief | Required |
|---|---|
| Levels | at least 2 |
| Walls, floors | at least 6 walls, 1 floor |
| Rooms | at least 4, each with a name of its own, a number and an area |
| Doors, windows | at least 3 of each, marks of their own |
| Schedules | a door schedule with Mark and Family and type; a room schedule with Number, Name, Area |
| Sheets | at least 3, each with a view or a schedule; Drawn by filled |
| Project information | Project number filled |
| Change history | at least 1 dated revision with a description, 1 entry in the journal, 1 interim save |

Template of a requirement list (copy it into your brief):

| What | Required | How it is checked (the tool's check, or "reviewer") |
|---|---|---|
| … | … | … |

## The deliverables (every brief)

| Deliverable | From the tool | What the check reads |
|---|---|---|
| the project file (.json) | **Save to file** | everything in the requirement list; the delivered file is the one with the most steps |
| interim saves (.json) | **Save to file**, at the end of a session | the same project's GUID, fewer steps, in order |
| IFC4 (.ifc) | **Download IFC** | building storeys, spaces with an area quantity, doors and windows with a Tag, stairs; that it is the delivered project's own export (the IfcProject's GlobalId, the storeys at the project's levels) |
| the sheets (.pdf) | **Download sheets as PDF…** | at least one page per sheet of the project; the PDF's title is the project's name and its pages carry every sheet number |
| the schedules (.txt) | **Export TXT** in each schedule | a text whose headings and rows are the project's schedule as it is now |
| the portfolio page (.html) | **File › Portfolio** (lesson 25) | made by the tool (its mark and at least one project); loading nothing from the network or from other files, running no script. Missing, it is a warning, but the evidence is then not complete. Whether it holds personal data is for the reviewer |

A package's files are checked together on the lesson file check page (`app/check/?lesson=18.1` … `18.4`) or with
`node bim/lessons/18-capstone-projects/check.mjs <1|2|3|4> <files…>`. Nothing is sent anywhere. The package is a
folder of open files; it is not the information container format of ISO 21597-1:2020.

## The checks by criterion

| Rubric criterion | Check ids |
|---|---|
| model | `level:<cm>`, `levels`, `walls`, `walltype`, `floors`, `roofs`, `stairs`, `railings`, `model:errors` |
| information | `rooms`, `rooms:named`, `rooms:area`, `rooms:total`, `room:<number>`, `rooms:numbering`, `rooms:perStorey`, `doors`, `doors:marks`, `doors:fireRating`, `doors:fireRating:labels`, `doors:accessible`, `windows`, `windows:marks`, `info`, `info:number` |
| documentation | `schedule:<category>`, `sheets`, `sheets:content`, `sheet:<number>`, `sheets:<field>`, `pdf:pages`, `pdf:project`, `txt:<category>` |
| exchange | `ifc:read`, `ifc:storeys`, `ifc:spaces`, `ifc:doors`, `ifc:windows`, `ifc:stairs`, `ifc:project`, `ifc:levels` |
| history | `history:revisions`, `history:issued`, `history:clouds`, `history:journal`, `history:shared`, `history:published`, `history:saves` |
| package | `deliver:<kind>`, `project:read`, `portfolio:made`, `portfolio:offline` |
