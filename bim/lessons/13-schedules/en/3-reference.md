---
lesson: 13-schedules
kind: reference
lang: en
title: "Reference: schedule fields, filters, sorting and grouping, editing, export"
objectives: [K16.a, K16.b, K16.c]
terms: [schedule, field, filter, sort-group, itemize, grand-total, cell]
minutes: 10
tool: bim.compu.tr
---

# Reference: schedule fields, filters, sorting and grouping, editing, export

Names in the tool are the spec's (bim/docs/p2a-spec.md §2.4, §7).

## Categories and default fields

| Category | Default fields |
|---|---|
| Door, Window | Mark, Family and type, Width, Height, Level |
| Room | Number, Name, Area, Level |
| Wall, Floor, Ceiling, Roof, Column, Component, Stair, Ramp, Railing | (choose) |

Fields of every category: its built-in parameters (instance and type), and **Family**, **Type**, **Family and type**,
**Level**, **Count**.

## Filter

| | Tool |
|---|---|
| how many | up to 8, all must hold |
| operators | equals, does not equal, greater than, less than, contains, begins with |
| text | case-sensitive |
| a hidden field | may filter |

Lengths compare in cm, areas in cm² (whatever the display unit).

## Sort/Group

| Option | Tool |
|---|---|
| keys | up to 4, ascending or descending |
| per key | Header, Footer (title, count, totals), Blank line |
| Itemize every instance | on: one row per element; off: rows with equal sort values collapse |
| no sort key, itemize off | one row |
| Grand totals | a last row with counts and totals |
| Count | can be shown; not a sort key |

A collapsed row shows a value where all its elements agree, otherwise "—".

## Editing cells

| Cell | Typing into it |
|---|---|
| instance parameter | sets it on the row's element (several: asks) |
| type parameter | sets it on the type: every element of it |
| read-only (Area, Count, Family and type, …) | refused (grey) |

## Export

| | Tool |
|---|---|
| file | TXT (tab, double quotes, one header row) or CSV |
| field delimiter | tab (TXT), comma (CSV) |
| text qualifier | double quote |
| headers | one row |
