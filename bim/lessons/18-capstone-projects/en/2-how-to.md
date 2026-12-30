---
lesson: 18-capstone-projects
kind: how-to
lang: en
title: "Capstone projects: how to deliver, check and defend a package"
objectives: [K21.a, K21.b, K21.c]
terms: [room, mark, schedule, sheet, revision, revision-cloud, ifc]
minutes: 30
---

# Capstone projects: how to deliver, check and defend a package

Short recipes for the capstone. Each step is the tool's; the briefs are on the reference page.

## Turn a brief into a checklist

1. Copy the brief's requirement table into a text file.
2. Add a column "where in the tool" to each row: levels in **Levels and grids…**, project information in **Project
   information…**, revisions in **Revisions…**, sheet moves in **Sheet states**, marks in each door's and window's
   properties.
3. Mark the rows the tool's check reads (the reference page's table of checks) and the rows only a reviewer judges.

## Check the open project against a brief

1. Open **Capstone check** (search **Find a command** for `capstone`, or **All**).
2. Choose the **Brief** and press **Check**.
3. Fix the first ✗ from the top; press **Check** again. The checks are in the order you work: levels, model, rooms,
   doors and windows, schedules, sheets, project information, history.

## Keep the change history

- At the end of every session: **Save to file**, and keep the file under a new name (for example with the date).
  Do not overwrite your earlier saves: they are the interim saves.
- When you send a set of sheets to someone: **Revisions…**, give the revision a description and a date (YYYY-MM-DD),
  tick **Issued** once it is sent.
- Show a later change with a revision cloud of a revision that is not issued yet.
- In **Sheet states** move a sheet to shared, or to published, with a date and a note (lesson 17). The journal only
  grows.

## Export and check the whole package

1. From the final model: **Save to file**, **Download IFC**, **Download sheets as PDF…**, and **Export TXT** in each
   required schedule.
2. **File** › **Portfolio**: choose your brief under **The capstone brief's check** (already chosen when you ran
   **Capstone check** on this project), leave **Empty the people fields of the title blocks** ticked, then **Make the
   portfolio** and download its HTML. The portfolio shows the brief's check report; the interim saves and the page
   itself are checked in step 4.
3. Put all files, interim saves included, in one folder.
4. **Lessons** › **Lesson check**, choose "Lesson 18.N" for your brief, drop all files together.
5. Or in a clone: `node bim/lessons/18-capstone-projects/check.mjs N files… --en`.

## Keep personal data out

- Drawn by and Checked by: initials or a participant code, not a full name.
- Client name and Project address: the brief's made-up values.
- The tool sends nothing anywhere; you decide who gets the package.

## Prepare a short defence (instructor review)

Write two or three sentences for each of these and keep them with the package:

1. Which requirement was the hardest to meet, and how did you meet it?
2. One decision you would make differently now, and why.
3. Point at one revision and say what changed and why.
4. What the automatic check does not show about your work.
5. Which information in your model a builder would use first, and in which file.
