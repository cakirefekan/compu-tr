---
lesson: 01-levels-types
kind: how-to
lang: en
title: "How to: types, levels, grids, formulas"
objectives: [2.4.c, 2.1.a, 2.1.b, 1.5.b, 1.1.b, 1.2.a]
minutes: 15
tool: bim.compu.tr
---

# How to: types, levels, grids, formulas

Short recipes. Why it works this way is in 4-explanation.md, every parameter in 3-reference.md.

## Make a new layered wall type

1. In the project tree press **…** next to a similar wall type (or select a wall, **Edit type**). In the **Type
   editor**: **Duplicate**, give it a new name, **OK** (names are unique in a family).
2. **Layers** tab: **Add a layer**, **Up** / **Down**, a function, material and thickness on each row; keep the core
   layers together.
3. **Apply**. Duplicating does not change the selected element's type; to change it, tick **Give the new type to the
   selected elements** in the editor, or choose the new type in the element's **Type** selector.

If it does not save: every layer other than a membrane is at least 0.4 cm, a membrane exactly 0 cm, the core is not
empty and its layers are thicker than 0; the function order may not rise from the core towards the faces.

## Change all elements of a type, or only one

- **All:** select an element › **Edit type** › change the value. At the bottom it says "Elements that will change: N".
- **Only one:** select the element › change it in **Instance parameters**.
- **A few, to another value:** duplicate the type, change the value in the new type, select those elements and
  change their type to the new one.

A value in the **Type parameters** block cannot be changed per element; that limit is deliberate.

## Add a reference level without a plan

**Levels and grids** › **Add a level** › **Name**, **Elevation**; **Building storey** and **Has a plan** cleared. Elements can be
constrained to it; it is not written to IFC as a storey.

## Change a level's elevation

Change the elevation in **Levels and grids**. Walls, floors and other elements constrained to that level come with
it. A level cannot be deleted while elements are constrained to it; the tool lists them.

## Rename a grid

Select the grid › **Name**. Names are unique in the project. The next grid drawn continues this name (A → B, A1 → A2).

## Constrain a wall's top to a level, or not

- To a level: **Top level** a level, and a **Top offset** if needed. **Free height** is then worked out, not typed.
- Unconnected: **Top level** *—* (none), **Free height** typed in.

## Add a parameter with a formula to a family

In a loadable family (door, window, column, component): **Edit type** › **Family parameters and formulas** › **A new
family parameter**: **Parameter** (the name), **Kind**, **Type / instance**, **Formula**, **Add**; then **Apply**. A type formula may use only type parameters; an instance formula may use
both. Write units on constants (`10 cm`) and use a decimal point.

> **In BimApp this is called…** Duplicating a type: *Edit Type* › *Duplicate*. A family parameter and a formula: in the
> family editor, *Family Types* › *Add*, *Instance* or *Type*, the *Formula* column. Editing a family from a project and
> loading it back: *Edit Family*, then *Load into Project*.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
