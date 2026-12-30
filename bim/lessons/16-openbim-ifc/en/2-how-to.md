---
lesson: 16-openbim-ifc
kind: how-to
lang: en
title: "The IFC inspector: how to…"
objectives: [K19.a, K19.b, K19.c]
terms: [ifc, spatial-structure, type, material, property-set, quantity-set]
minutes: 10
tool: bim.compu.tr
---

# The IFC inspector: how to…

## Open an IFC file

**File menu** › **Open an IFC file to inspect…**, or **Inspect IFC** in the command search (Ctrl K); pick the file.
Dragging the file onto the tool and dropping it opens it in the inspector too (a project file opens as the project).
IFC2x3, IFC4 and IFC 4.3 are read; the schema is read from FILE_SCHEMA in the file's header.

## See the project's own IFC without a download

In the inspector, **This project's IFC**. The project is turned into IFC4 and opened in the inspector; no file is
downloaded.

## See the schema, the units, the writer

The **File** tab in the left column: **Schema (FILE_SCHEMA)**, **View definition**, **File name**, **Written at**,
**Writing system**, **Units**, **Records**.

## Find how many of a kind there are

The **Counts** tab; a click on a row lists only that kind. **Back to the tree** returns to the tree.

## Read an element's properties

Click the element in the tree or in 3D. On the right: **Type**, **Material**, **Contained in**, **Property sets**,
**Quantities** and the closed **Attributes** row. A set marked "from the type" belongs to the type. **Zoom to
selection** goes close to it in 3D; **Fit** shows the whole model.

## Find an element in the project

When the file you opened was exported from this project, the right column says "This GlobalId is in the open project
too.". **Select in the project** selects it in the plan.

## See what was not drawn

The bottom line counts the shapes drawn, partly drawn and not drawn. The **Not fully drawn** button lists them; an
element's **In 3D** row gives the reason (a kind of geometry that is not read, an opening not cut out, a cut not made).
