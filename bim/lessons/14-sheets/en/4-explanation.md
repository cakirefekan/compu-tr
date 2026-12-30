---
lesson: 14-sheets
kind: explanation
lang: en
title: "Why a sheet is a view of views"
objectives: [K18.a, K18.b]
terms: [sheet, title-block, viewport, view-title, revision, revision-cloud, sheet-list, project-information]
minutes: 10
---

# Why a sheet is a view of views

A sheet does not hold drawings: it shows views. The plan on A101 is the Level 0 view itself, through a window (a
viewport). This is why its size is the view's crop and scale, why its title is the view's name unless you give it a
**Title on sheet**, and why a note added while the view is edited in place belongs to the view. One view goes on one sheet only;
to show the same part of the model twice you duplicate the view. A schedule is different: it is a
table read from the model, and the same table may be shown on many sheets.

A title block is a template for the information around the drawings. Its fields read two kinds of values. A sheet's
own values (its number and name, who drew and checked it) differ from sheet to sheet. Project information (the client,
the project number, the address) is one value for the whole project; typed once, every sheet shows it. Some fields are
not typed at all: the scale is worked out from the views on the sheet ("As indicated" when they differ), and the
current revision from the revisions the sheet shows.

Revisions follow changes after the drawings were issued. A revision is a row of one table for the whole project; a
cloud marks where a change is, in a view or on the sheet itself, and carries one revision; the title block's revision table then
lists what the sheet shows. Issuing a revision freezes it: its row and its clouds cannot change unless you un-issue it
first, so that what was sent out stays as it was sent.

Printing to PDF closes the loop: each page is the paper of its title block, and a view drawn at 1:100 measures 1:100
on the page. The tool writes the drawings in millimetres on the paper, so a ruler on the printed sheet reads the
model's lengths at the view's scale.
