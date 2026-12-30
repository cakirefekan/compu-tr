---
lesson: 01-levels-types
kind: reference
lang: en
title: "Reference: parameters, scope, the formula language"
objectives: [K01.a, K01.b, K02.b, K03.a, K07.a, K07.c, K09.a, K12.b, K12.c]
terms: [level, level-elevation, grid, project-information, family, type, instance, type-parameter, instance-parameter, wall, wall-type, layer, location-line, floor, door, window, room, formula, material, duplicate-type]
minutes: 20
tool: bim.compu.tr
---

# Reference: parameters, scope, the formula language

The parameters this lesson uses. (T) type, (I) instance, (RO) read-only, computed by the tool. Lengths in cm, areas in
m².

## The model chain

**Category › family › type › instance.** Categories are fixed (wall, floor, door, window, room, level, grid, …).
System families (wall, floor, level, grid, room, …) exist in every project and cannot be deleted; their types can be
duplicated. Loadable families (door, window, column, component) are loaded into a project from the tool's library.
One-off, project-specific families do not exist in this tool.

## Level

| Parameter | Scope | Meaning |
|---|---|---|
| Name | I | the level's name |
| Elevation | I | height above ±0 |
| Building storey | I | a functional storey; written to IFC as a storey (IfcBuildingStorey) |
| Has a plan | I | has its own floor plan and ceiling plan in the Project panel |

Deleting a level: refused while elements are constrained to it; the message lists them. The last level cannot be
deleted.

## Grid

| Parameter | Scope | Meaning |
|---|---|---|
| Name | I | the name in the bubble, unique in the project; the next grid continues it |
| Bubble at start, Bubble at end | I | which end shows the bubble |

## Wall

| Parameter | Scope | Meaning |
|---|---|---|
| Base level | I | the level the bottom is constrained to |
| Base offset | I | up/down from that level |
| Top level | I | the level of the top, or none (*—*) |
| Top offset | I | up/down from the top level |
| Free height | I (RO when a top level is set) | typed when there is no top level; measured up from the base |
| Location line | I | which plane of the wall the drawn line is: wall centre, core centre, outer/inner finish face, outer/inner core face |
| Bounds rooms | I | part of a room boundary |
| Length, Area, Volume | I (RO) | from the geometry |
| Layers | T | exterior to interior: function, material, thickness, core |
| Width | T (RO) | the sum of the layers |
| Function | T | exterior / interior |
| Load bearing, Fire rating | T | written to Pset_WallCommon in IFC |

Layer rules: at least one core layer; core layers together and thicker than 0; a membrane exactly 0; other layers at
least 0.4 cm; the function order (structure, substrate, thermal / air, finish 1, finish 2) does not go back from the
core towards either face. In this tool a layer's priority is its function's place in that order.

## Floor

| Parameter | Scope | Meaning |
|---|---|---|
| Level | I | the level it is constrained to |
| Height above level | I | where the top face is relative to the level |
| Bounds rooms | I | |
| Area, Perimeter, Volume | I (RO) | |
| Layers, Thickness (RO) | T | top to bottom |

## Door and window

| Parameter | Scope | Meaning |
|---|---|---|
| Level | I (RO) | the host wall's base level |
| Sill height | I | from the level to the lower edge |
| Head height | I (RO) | sill + height |
| Facing flipped, Hand flipped (the Flip facing, Flip hand buttons) | I | the swing (door) |
| Width, Height, Frame width, Frame depth, Material | T | type values in this tool |

Doors and windows are hosted by a wall; they cut an opening in it and move with it.

## Room

| Parameter | Scope | Meaning |
|---|---|---|
| Name, Number | I | the number is unique in the project |
| Upper limit level, Upper limit offset | I | the room's upper boundary: a level and an offset from it |
| Area, Perimeter, Volume | I (RO) | from the room-bounding elements; in this tool from the walls' finish faces |
| Enclosed | I (RO) | whether the boundary closes |

## Scope rules

- A type value changes **every** instance of the type; an instance value only that instance.
- The properties panel shows type and instance in separate blocks. The type block is not edited there: **Edit type…**.
- Read-only values are computed; they cannot be typed and take no formula.
- **Duplicate** copies every type value (layers included) under a new name. When elements of the family are
  selected, **Give the new type to the selected elements** comes ticked and **Apply** gives them the new type; clear
  it to keep their type.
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
