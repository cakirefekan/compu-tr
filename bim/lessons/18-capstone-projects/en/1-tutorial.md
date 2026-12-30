---
lesson: 18-capstone-projects
kind: tutorial
lang: en
title: "Capstone projects: deliver a brief end to end, check it and keep its history"
objectives: [K21.a, K21.b, K21.c]
terms: [room, mark, schedule, sheet, revision, revision-cloud, ifc]
minutes: 480
tool: bim.compu.tr
export: [json, ifc, pdf, txt, html]
check: [auto, auto, auto, auto, auto]
checker: bim/public/app/check/checks-capstone.js (BRIEFS, checkDeliverables)
---

# Capstone projects: deliver a brief end to end, check it and keep its history

This tutorial takes Project 1 (a single-storey house) through once, end to end: read the brief, turn its requirements
into the model one by one, keep the work's history, export the delivery package and read the tool's automatic check.
Projects 2, 3 and 4 go the same way; their briefs are on the reference page (3-reference.md).

An honest note first. A capstone shows your competence in this tool and in open BIM ideas; it is not a certificate.
Expertise comes with practice on real projects, in a team, over years. The tool's check collects evidence; it does
not grade: whether the design is good is for a reviewer (4-explanation.md, the rubric).

You need: a browser tab with bim.compu.tr, and what you did in lessons 01–17. Time: about 8 hours with breaks, over
several days. At the end of every session take an interim save with **Save to file** and keep the file: interim saves
are part of the delivery package.

## 1. Read the brief and write a to-do table

Open Project 1 on the reference page. A brief has four parts: site and area, requirements, an information
requirements page, deliverables. Write every requirement on a line of paper or a text file with a note of where it
lives in the tool: a level's name in **Levels and grids…**, the project number in **Project information…**, Drawn by
in the title block's fields. That table is your own checklist; the tool's check reads the measurable rows of it.

The information requirements page is a small practice of lesson 17's idea: who asks, for what, which information,
when, in what form. No more and no less: if the brief asks for no furniture, modelling furniture earns nothing.

## 2. Levels, wall type, walls

1. **File menu** › **New project**; **Project information…**: **Project name** `B1 House`, **Length unit** **cm**, **OK**.
2. **Levels and grids…**: name the level at 0 `Ground floor` and the one at 300 `Roof` (lesson 01, steps 1–2).
3. Duplicate the exterior wall type and name it `B1-DIS` (lesson 01, step 4).
4. Four exterior walls of `B1-DIS`: a 1000 × 800 cm rectangle, from Ground floor to Roof. Then the inner walls: one
   right across at x = 600, and one at y = 400 to its right (lesson 01, step 5).
5. A floor from the walls (lesson 01, step 6). When you are done, **Save to file**: this is the first interim save.

## 3. Rooms, names and numbers

Put a room in each of the three parts (lesson 01, step 9) and give each the brief's number and name: `01 Living room`,
`02 Bedroom`, `03 Bathroom`. The tool's default name ("Room") is not enough; the check counts it as "no name of its
own". Each room's area shows in the properties panel: a room with an area of 0 is not closed by its walls.

## 4. Doors, windows and marks

Place at least three doors and three windows (lesson 01, steps 7–8). Every door and window needs a mark of its own and
no two may share one: `D-01`, `D-02` … and `W-01`, `W-02` … (lesson 11). The check shows empty and repeated marks
separately.

## 5. Roof

A roof from the exterior walls, on the Roof level (lesson 03). The model must have no errors: warnings (!) may stay,
errors may not.

## 6. Schedules

Make two schedules (lesson 13): a door schedule (at least the Mark and Family and type fields) and a room schedule
(Number, Name, Area). Take a text file of each with **Export TXT**. Take the texts from the final model: if you add a
door and do not export again, the check says the text "does not match the project's schedule as it is now".

## 7. Sheets and project information

1. Two sheets (lesson 14): `A101` Ground floor plan (with Ground floor's plan on it) and `A102` Section (with a
   section or an elevation on it).
2. Fill Drawn by on every sheet. You need not write your name: your initials or a participant code (e.g. `P1`) will
   do. Write no personal information.
3. **Project information…**: Project number `B1-2027`, Client name and Project address from the brief (the brief's
   made-up values: no real person or place).

## 8. The change history

The history is evidence that the work was done over time and by you. Project 1 asks for three things:

1. **Revisions…**: give the first revision a description (`First issue`) and a date (`2027-01-10`, YYYY-MM-DD)
   (lesson 14).
2. A revision cloud is not required in Project 1 but is in Projects 2 and 3; draw one in the plan if you want to try.
3. At least one interim save: the file you saved at the end of step 2. An interim save is an earlier file of the same
   project; the tool knows it by the project's GUID and the number of steps taken in it. Another project's file, or a
   copy of the delivered file, is not an interim save.

Projects 2 and 3 also ask for issued revisions and for sheet moves in the journal of **Sheet states** (lesson 17).

## 9. Check in the tool

Type `capstone` in the command search (**Find a command**), or open **Capstone check** under **All**. Choose Project 1
as the **Brief** and press **Check**. Each line is one check: ✓ holds, ✗ an error, ! a warning. Fix one ✗ (say, a
room's name) and **Check** again: the line turns ✓. When all hold, the last line says "Automatic evidence complete".
That is not a grade.

## 10. The delivery package and its check

Export these from the final model and put them in one folder:

- **Save to file**: the project file (.json), and the interim save from step 2;
- the IFC (Industry Foundation Classes) file (IFC4): **Download IFC**;
- **Download sheets as PDF…**: both sheets in one PDF;
- the two schedules' texts (.txt);
- the portfolio page (.html): made with **File** › **Portfolio** (lesson 25); without it the check only warns, but the
  evidence is not complete.

Open the lesson file check page (**Lessons** › **Lesson check**), choose "Lesson 18.1" and drop all the folder's files
together. The files do not leave your computer. The page knows each file by its content: it tells the delivered file
not by its name but by having the most steps.

## 11. Assess yourself

Open the rubric (rubric.json; explained in 4-explanation.md). The page showed the rows the automatic evidence covers.
Read the rest yourself: is the plan legible, do the rooms suit their purpose, can you explain your decisions in two
sentences? If you want a peer or instructor review, you give the package to that person yourself; the tool uploads
nothing.

## Self-check

- [ ] I wrote every requirement of the brief as a line and know where it lives in the tool.
- [ ] **Capstone check** says "Automatic evidence complete" for Project 1.
- [ ] The package check page shows no errors; I read the warnings.
- [ ] No personal information on the sheets; Drawn by is a code or initials.
- [ ] I applied the rubric's reviewer rows to my own work.
