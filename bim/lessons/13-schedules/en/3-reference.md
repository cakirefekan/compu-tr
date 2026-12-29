---
lesson: 13-schedules
kind: reference
lang: en
title: "Reference: schedule fields, filters, sorting and grouping, editing, export"
objectives: [3.4.a, 3.4.b, 3.4.c]
minutes: 10
tool: bim.compu.tr
---

# Reference: schedule fields, filters, sorting and grouping, editing, export

Names in the tool are the spec's (bim/docs/p2a-spec.md §2.4, §7); the last column is the BimApp 2026 help's
(sources.md A218–A220, A252–A257).

## Categories and default fields

| Category | Default fields | In BimApp |
|---|---|---|
| Door, Window | Mark, Family and type, Width, Height, Level | a category from the list (A219) |
| Room | Number, Name, Area, Level | |
| Wall, Floor, Ceiling, Roof, Column, Component, Stair, Ramp, Railing | (choose) | |

Fields of every category: its built-in parameters (instance and type), and **Family**, **Type**, **Family and type**,
**Level**, **Count**.

## Filter

| | Tool | In BimApp (A253) |
|---|---|---|
| how many | up to 8, all must hold | "up to 8 filters, and all filters must be satisfied" |
| operators | equals, does not equal, greater than, less than, contains, begins with | one named in Vendor video: "Next select 'Begins with' in the next drop down menu." (A270); the full list is not on a page opened |
| text | case-sensitive | "Filters are case sensitive." |
| a hidden field | may filter | add it, then hide it |

Lengths compare in cm, areas in cm² (whatever the display unit).

## Sort/Group

| Option | Tool | In BimApp (A254) |
|---|---|---|
| keys | up to 4, ascending or descending | *Sort By*, *Then By* |
| per key | Header, Footer (title, count, totals), Blank line | the same names |
| Itemize every instance | on: one row per element; off: rows with equal sort values collapse | "all instances of an element in individual rows" |
| no sort key, itemize off | one row | "all instances collapse to one row" |
| Grand totals | a last row with counts and totals | (on its own page, not opened) |
| Count | can be shown; not a sort key | "any field in a schedule except Count" |

A collapsed row shows a value where all its elements agree, otherwise "—" (our rule; BimApp has *Multiple Values
Indication Settings*, a page not opened).

## Editing cells

| Cell | Typing into it | In BimApp (A255) |
|---|---|---|
| instance parameter | sets it on the row's element (several: asks) | "To edit a cell, click in it." |
| type parameter | sets it on the type: every element of it | "changes to a type are propagated to all instances" |
| read-only (Area, Count, Family and type, …) | refused (grey) | |

## Export

| | Tool | In BimApp (A218) |
|---|---|---|
| file | TXT (tab, double quotes, one header row) or CSV | delimited text |
| field delimiter | tab (TXT), comma (CSV) | tab, space, comma or semicolon |
| text qualifier | double quote | single quote, double quote, or none |
| headers | one row | "One row: only the bottom column header exports." or multiple rows |
