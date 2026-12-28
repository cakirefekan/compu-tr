---
lesson: 13-schedules
kind: explanation
lang: en
title: "Why a schedule is a view of the model, not a table you keep"
objectives: [3.4.a, 3.4.b, 3.4.c]
minutes: 10
tool: bim.compu.tr
---

# Why a schedule is a view of the model, not a table you keep

## The same doors, counted once

A door schedule on paper is a table someone keeps up to date by hand: every change of the plan is a change of the
table, and the two drift apart. In a model the doors are already there, each with its type, its width, its level and
its mark. A schedule only reads them and lays them out in rows: a schedule is "a tabular display of information,
extracted from the properties of the elements" (sources.md A252). That is why it cannot be out of date: "All schedules
update automatically when you modify the model."

## Fields, filters, sorting: three questions

Setting up a schedule is answering three questions.

- **What do I want to know about each element?** The fields: mark, type, width, level. Their order is the columns'
  order (A220).
- **Which elements?** The filters: only Level 0, only doors wider than 90 cm. All filters must hold, at most eight,
  and text is compared exactly, capital letters included (A253). So a filter on "level 0" misses "Level 0".
- **In what order, and grouped how?** Sorting puts rows in order; a header, a footer and a blank line mark where one
  group ends and the next begins (A254).

## One row per element, or one row per kind

An ordering schedule (how many doors of each type must the joiner make?) and a fitting schedule (which door goes in
which opening?) ask for different rows. *Itemize every instance* is that choice. On, every door is a row. Off, rows
with the same sort values collapse into one, and a **Count** says how many it stands for (A254). With nothing to sort
by, everything collapses to one row: the schedule cannot know what "the same" means unless a sort field says so.

A collapsed row can only show a value that all its elements share. Width is a type value, so a row of one type has one
width; a mark is an instance value, and a row of three doors has three marks, which is why an ordering schedule leaves
the mark out.

## Typing into the model through the table

A schedule is also a place to edit. Typing a mark into a cell writes it to that window, as if you had typed it in the
window's properties; the next schedule, tag or IFC export shows it. Typing a width into a row of a door type writes the
type, and so every door of that type changes, also those the filter hides (A255: "changes to a type are propagated to
all instances of that type"). This is powerful and easy to do by mistake, which is why the tool asks first and says
how many elements will change.

## Why export to text

A schedule is most useful outside the drawing: in a cost estimate, an order to a supplier, a check against a brief.
Delimited text is the simplest form every spreadsheet reads (A218: "a delimited text file that spreadsheet programs
can open"). It is also what this lesson's checker reads, so the same check works for the tool's file and for BimApp.
