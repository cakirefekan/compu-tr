---
lesson: 11-text-tags
kind: explanation
lang: en
title: "Why a note belongs to a view, and why a tag only shows a value"
objectives: [3.1.a, 3.1.c, 3.2.a, 3.2.c, 3.2.d]
minutes: 10
tool: bim.compu.tr
---

# Why a note belongs to a view, and why a tag only shows a value

## Two kinds of words on a drawing

Some words on a plan are about the building: "OFFICE" painted on a wall, the letters of a sign over a door. They have
a place in space and a size in centimetres, and they are seen from every side. That is model text: an element of the
model, on a level, drawn in plans and in 3D.

Most words on a plan are about the drawing: "All dimensions in cm", "Main entrance" with an arrow. They are written for
one sheet of paper at one scale. That is a text note: it belongs to the view it was written in and nowhere else, and
its size is the size of its letters on paper. When the scale changes from 1:100 to 1:50 the walls are drawn twice as
big; the note keeps its letters, because a reader's eye does not change size with the scale (sources.md A205: "The
printed size of the text is defined in the Type Properties").

BimApp says the same of its notes: "The text is an annotation element and is visible only in the view in which you
place it." (A281).

Notes are not in the IFC file: they describe the drawing, and IFC describes the building. The tool's IFC export
leaves model text out as well, for now (bim/docs/ifc-map.md §8). BimApp can write some drawing elements to IFC on
request: its export option *Export 2D plan view elements* is there "to include 2D elements supported by IFC export
(notes and filled regions)." (A282). That is a choice made at export, which shows again that the notes are not part
of the building.

## Why notes have types

A set of drawings is easier to read when every general note looks the same and every room name looks the same. A text
type is that agreement written down once: font, size on paper, bold, background. Changing a type changes every note of
it. To have a few notes look different, you do not change those notes one by one: you duplicate the type, give the copy
a name that says what it is, change it, and assign it. It is the same mechanism as for wall types (lesson 01), applied
to letters. Vendor video says it the same way: to change the size of text placed with the Text tool, "create a
duplicate family, and make the necessary change" (A205).

## A box, a leader, an alignment

A note has a point (where you clicked), and its text is placed round that point by its alignment: left, centre or right,
top, middle or bottom. A note with no width writes each line as you typed it; a note with a width wraps its words to
fit, which is what long notes need. A leader is a line from the note to what it is about, so that the note can stand
where there is room and still point at the door it describes.

## A tag shows; the element holds

A door tag that reads "D-01" does not own the number. The number is the door's **Mark**, a value of the door, which a
schedule lists and an IFC file writes. The tag is a small annotation that shows that value in one view (A211: "Rooms and
room tags are separate but related BimApp components"; A214: a door tag displays "the value of the door’s Mark
property"). So:

- deleting a tag leaves the door and its mark;
- typing into a tag writes the value to the element (A213: "the tag becomes a control when selected");
- a second tag of the same door in another view shows the same value, and changes with it.

## Why door numbers only warn

A door mark is a label people choose: some offices number doors by room (101-1, 101-2), some by floor. Two doors with
one mark is usually a mistake, but not always, so both this tool and BimApp warn and let you go on (A215: "BimApp warns
you, but allows you to continue using it."). A room number is how a room is found in a building; BimApp own page says
it "must be unique" and still only warns (A70). This tool refuses a taken room number: that is our rule, kept from P1,
so that a schedule of rooms never has two rows with one number.
