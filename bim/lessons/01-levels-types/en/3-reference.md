---
lesson: 01-levels-types
kind: reference
lang: en
title: "Reference: parameters, scope, the formula language"
objectives: [1.1.a, 1.1.b, 1.2.b, 1.3.a, 1.7.a, 1.7.c, 2.1.a, 2.4.b, 2.4.c]
minutes: 20
tool: bim.compu.tr
---

# Reference: parameters, scope, the formula language

The parameters this lesson uses. (T) type, (I) instance, (RO) read-only, computed by the tool. Lengths in cm, areas in
m². The last column is the same concept's name in the BimApp 2026 help (pages in sources.md, A5–A22); empty where the
name was not verified or does not come up in the lesson.

## The model chain

**Category › family › type › instance.** Categories are fixed (wall, floor, door, window, room, level, grid, …).
System families (wall, floor, level, grid, room, …) exist in every project and cannot be deleted; their types can be
duplicated. Loadable families (door, window, column, component) are loaded into a project from the tool's library.
One-off, project-specific families do not exist in this tool.

## Level

| Parameter | Scope | Meaning | In BimApp |
|---|---|---|---|
| Name | I | the level's name | Name |
| Elevation | I | height above ±0 | Elevation |
| Building storey | I | a functional storey; written to IFC as a storey (IfcBuildingStorey) | Building Story |
| Has a plan | I | has its own floor plan and ceiling plan in the project tree | (Make Plan View, when adding a level) |

Deleting a level: refused while elements are constrained to it; the message lists them. The last level cannot be
deleted.

> **In BimApp this is called…** *Make Plan View* "is enabled by default", and such a level "has an associated floor plan
> view and a reflected ceiling plan view", as here. Deleting a level is where BimApp differs: "BimApp also deletes
> associated views and model elements that are hosted by the level", after a warning that lists them ("You can cancel
> the deletion request if needed."). This tool refuses instead.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## Grid

| Parameter | Scope | Meaning |
|---|---|---|
| Name | I | the name in the bubble, unique in the project; the next grid continues it |
| Bubble at start, Bubble at end | I | which end shows the bubble |

## Wall

| Parameter | Scope | Meaning | In BimApp |
|---|---|---|---|
| Base level | I | the level the bottom is constrained to | Base Constraint |
| Base offset | I | up/down from that level | Base Offset |
| Top level | I | the level of the top, or none (*—*) | Top Constraint |
| Top offset | I | up/down from the top level | Top Offset |
| Free height | I (RO when a top level is set) | typed when there is no top level; measured up from the base | Unconnected Height |
| Location line | I | which plane of the wall the drawn line is: wall centre, core centre, outer/inner finish face, outer/inner core face | Location Line |
| Bounds rooms | I | part of a room boundary | Room Bounding |
| Length, Area, Volume | I (RO) | from the geometry | |
| Layers | T | exterior to interior: function, material, thickness, core | Structure |
| Width | T (RO) | the sum of the layers | Width |
| Function | T | exterior / interior | Function |
| Load bearing, Fire rating | T | written to Pset_WallCommon in IFC | |

Layer rules: at least one core layer; core layers together and thicker than 0; a membrane exactly 0; other layers at
least 0.4 cm; the function order (structure, substrate, thermal / air, finish 1, finish 2) does not go back from the
core towards either face. In this tool a layer's priority is its function's place in that order.

> **In BimApp this is called…** The same six functions (Structure, Substrate, Thermal/Air Layer, Membrane Layer,
> Finish 1, Finish 2) are listed on a 2026 page; Structure is "Layer that supports the remainder of the wall, floor, or
> roof." New in BimApp 2026: "The layer function and layer priority are no longer defined in a single setting."; the
> priority can be changed apart from the function. This tool keeps the two tied.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## Floor

| Parameter | Scope | Meaning | In BimApp |
|---|---|---|---|
| Level | I | the level it is constrained to | Level |
| Height above level | I | where the top face is relative to the level | Height Offset from Level |
| Bounds rooms | I | | Room Bounding |
| Area, Perimeter, Volume | I (RO) | | Area |
| Layers, Thickness (RO) | T | top to bottom | |

## Door and window

| Parameter | Scope | Meaning | In BimApp |
|---|---|---|---|
| Level | I (RO) | the host wall's base level | Level |
| Sill height | I | from the level to the lower edge | Sill Height |
| Head height | I (RO) | sill + height | Head Height |
| Facing flipped, Hand flipped (the Flip facing, Flip hand buttons) | I | the swing (door) | |
| Width, Height, Frame width, Frame depth, Material | T | type values in this tool | |

Doors and windows are hosted by a wall; they cut an opening in it and move with it.

## Room

| Parameter | Scope | Meaning | In BimApp |
|---|---|---|---|
| Name, Number | I | the number is unique in the project | Name, Number |
| Upper limit level, Upper limit offset | I | the room's upper boundary: a level and an offset from it | Upper Limit, Limit Offset |
| Area, Perimeter, Volume | I (RO) | from the room-bounding elements; in this tool from the walls' finish faces | Area |
| Enclosed | I (RO) | whether the boundary closes | |

## Scope rules

- A type value changes **every** instance of the type; an instance value only that instance.
- The properties panel shows type and instance in separate blocks. The type block is not edited there: **Edit type**.
- Read-only values are computed; they cannot be typed and take no formula.
- **Duplicate** copies every type value (layers included) under a new name. When elements of the family are
  selected, **Give the new type to the selected elements** comes ticked and **Apply** gives them the new type; clear
  it to keep their type. (As in BimApp: "the new type is assigned to the selected element", sources.md A74.)
- A type cannot be deleted while elements use it, or when it is the family's last type.

## The formula language

Formulas live in the parameters of loadable families and work for every type (a type formula) or every instance (an
instance formula) of the family.

| | |
|---|---|
| Operations | `+ - * / ^`, unary `-`, parentheses |
| Functions | `sqrt abs sin cos tan asin acos atan round roundup rounddown pi`, `if(condition, a, b)`, `and or not` |
| Comparisons | `<  >  =`; there is no `<=` or `>=`, write `not(a > b)` |
| Booleans | `yes`/`no` (TR: `evet`/`hayır`) |
| Numbers | decimal **point** (`1.5`); arguments separated by comma or semicolon |
| Units | `mm cm m`, angles `°` or `deg`: `90 cm`, `2.4 m`, `30°` |
| Names | parameter names are case sensitive; names with spaces as they are (`Frame width * 2`); built-in parameters may be written in either language |
| Not there | `log`, `ln`, `exp`, text functions |

Unit rules:

| Operation | Rule |
|---|---|
| `a + b`, `a - b` | both sides of the same kind (length + length) |
| `a * b`, `a / b` | powers of length add/subtract: length × length = area |
| `sqrt(a)` | the root of an area is a length |
| `sin cos tan` | take an angle, give a number; `asin acos atan` the reverse; angles in degrees |
| `round` etc. | keep the unit; a length is rounded as cm: in 10 cm steps `round(Width / 10 cm) * 10 cm` |
| `if(c, a, b)` | `c` a Boolean, `a` and `b` of the same kind |
| a bare number | a plain number; **its unit is never guessed**: `Width + 10` is an error ("10 cm?") |
| the result | must fit the parameter's kind: a length into a length, an area into an area |

Errors: syntax, unknown name, unknown function, number of arguments, units, kind, scope (a type formula cannot use an
instance parameter), cycle (A → B → A; referring to itself is a cycle too), not implemented (`<=`, `log`), domain (root
of a negative number, division by zero). The first seven are found while the formula is typed, and the formula is not
saved; domain errors depend on values and show as a warning on the element.

> **In BimApp this is called…** The formula operations and functions come from BimApp list (BimApp also has `log`,
> `ln`, `exp`); in BimApp too, parameter names in formulas are case sensitive and there is no `<=` or `>=`. BimApp
> guesses the unit of a bare number; this tool does not.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
