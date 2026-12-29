---
lesson: 11-text-tags
kind: tutorial
lang: en
title: "Notes, door numbers and room tags on a plan"
objectives: [3.1.a, 3.1.b, 3.1.c, 3.1.d, 3.1.e, 3.2.a, 3.2.b, 3.2.c, 3.2.d]
minutes: 45
tool: bim.compu.tr
---

# Notes, door numbers and room tags on a plan

In this lesson you put words on a drawing. You build a small office of two rooms and three doors, then write a
general note in a box, a short note with a leader that points at a door, and a sign on the wall that is part of the
model. You make a text type of your own. Then you tag the doors and the rooms, and you change a door's number and a
room's number by typing into their tags.

Keep to the names and numbers: the mirror task (5-mirror-task.md) checks the door and room numbers.

You need: a browser tab with bim.compu.tr. Time: about 45 minutes.


## 1. The office

1. **New**. **Project name** `L11 Office`, **Length unit** **cm**. Show the **Level 0** plan.
2. Choose **Wall**, the **Rectangle** mode, type **Basic wall: Brick 19 + plaster 2+2**. Click (0, 0), then
   (1000, 600).
3. Still in **Wall**, the **Line** mode: click (600, 0), then (600, 600). An interior wall splits the box.
4. Choose **Door**, type **Single door: 90 × 210 cm**. Click on the lower wall near x = 300, on the interior wall near
   y = 300, and on the lower wall near x = 800. Three doors.
5. Select each door in turn and look at **Mark** in the properties: **1**, **2**, **3**. The tool numbers doors in the
   order they are placed, whatever their type.
6. Choose **Room**. Clear **Tag on placement**. Click in the left part: **Name** `Office`, **Number** `1`. Click in
   the right part: **Name** `Store`; its **Number** is `2` by itself.

The rooms have no label on the plan now: the label of a room is a separate thing, a room tag, which you place in
step 6.

## 2. A general note in a box

1. Choose **Text ▸ box** (the annotation tools, next to the model tools). In the strip's **Text** box type
   `All dimensions in cm. Check on site before ordering doors.`
2. Click (50, 750), then (450, 700): the box between the two clicks sets the note's width. The words wrap at the
   box's right edge.
3. Select the note (**Select**, then click it). Drag the round handle on its right edge to the left: the lines wrap
   again at the new width (the properties show it as **Box width (0: no wrap)**).

A note placed with one click (**Text ▸ click**) has no width: it is one line per line you type. Dragging its edge gives
it a width, and from then on it wraps.

> **In BimApp this is called…** a *text note* (Annotate tab › *Text*). "Click once to place the note" for text that does
> not wrap; click and drag for a box: "The text box specifies the width of the text note". Dragging the box of a
> non-wrapping note later makes it wrapping.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 3. A text type of your own

1. With the note selected, press **Edit type**. The **Type editor** shows the **Text** family's type with its **Text
   size (mm)** (2.5), its **Text font**, **Bold**, **Italic**, **Underline**, **Width factor**, **Background** and
   **Show border**.
2. **Duplicate**, name `L11-NOTE 3.5`, **OK**. **Give the new type to the selected elements** comes ticked: clear it. Set
   **Text size (mm)** to `3.5` and **Text font** to **serif**. **Apply**.
3. Back in the drawing, the note still uses the old type. In the note's **Type** selector choose `L11-NOTE 3.5`: the
   note grows and changes its letters. That is assigning a type.
4. Open the view's properties (click an empty part of the drawing) and change the **Scale** from 1:100 to 1:50. The
   walls are drawn twice as big; the note's letters keep their size on the screen's paper. Set the scale back to 1:100.

The size of a text type is the size the letters have on paper, whatever the scale of the view. To get other letters,
you make another type, so that all notes of one kind stay alike.

> **In BimApp this is called…** *Text Note Type Properties*: *Text Font* ("The default font is Arial."), *Text Size*,
> *Bold*, *Italic*, *Underline*, *Width Factor*, *Background*, *Show Border*. "The printed size of the text is defined
> in the Type Properties"; to change it for text placed with the Text tool, Vendor video says to "create a
> duplicate family, and make the necessary change" (recorded with BimApp 2018, as the page says).
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 4. A note with a leader, aligned and turned

1. Choose **Text ▸ click** and the type `L11-NOTE 3.5` in the strip. Type `Main entrance` in the strip's **Text** box
   and click once at (300, -150).
2. With the note selected, choose **Leader ▸ one segment** and click on the door at (300, 0). An arrow now points from
   the note to the door. It leaves the note on the side the door is on, from the middle of the text (our rule); the
   note's properties list it as **Leader 1**.
3. Add a second note, `Store entrance`, with a two-segment leader: choose **Text ▸ click**, set **Leader** in the strip
   to **two segments**, type the words, then click the arrow's end on the door at (800, 0), the elbow at
   (750, -100), and last the note's place at (800, -150).
4. Select the first note: set **Horizontal align** to **center**, then **Vertical align** to **bottom**. The text moves
   round its point: centred on it, and above it.
5. Select the general note of step 2 and set its **Rotation** to `90`. It turns to read upwards. Set `180`: with
   **Keep readable** on (it is, by default), it does not stand on its head but reads left to right. Set `0` again.

> **In BimApp this is called…** leaders from the *Leader* panel: *No Leader*, *One Segment*, *Two Segments*, *Curved*,
> with left and right *attachment* points (top, middle, bottom); alignment from the *Paragraph* panel or the properties
> *Horizontal Align* (Left, Center, Right) and *Vertical Align* (Top, Middle, Bottom). *Keep Readable*: the text
> "never displays upside-down". A note is turned with its rotate control.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

The tool has no curved leaders (bim/docs/p2a-spec.md §14).

## 5. A sign on the wall: model text

1. Choose **Model text** (plans only). Type `OFFICE` in the strip's **Text** box and click at (300, 20), just inside
   the lower wall, in the **Level 0** plan: it stands on that level.
2. Look at **3D**: the letters stand in the model with a small depth. A text note is not there: notes belong to the
   one view they were written in.

> **In BimApp this is called…** *Model Text* (Architecture tab › Model panel): "Model text is a work plane-based 3D
> element", for signs and lettering on a building. Its type sets font and size for all model text of that type.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 6. Tags: one door, all the doors, the rooms

1. Choose **Tag**. In the strip: **horizontal**, **Leader** ticked, **attached end**. Click the door at (320, 0), beside the end of the note's leader: a
   **Door tag: Mark** shows **1** just above it, with a leader to the door. It shows the door's **Mark**.
2. Choose **Tag all**. In its dialog (**Tag all not tagged**) tick **Door** and **Window** under **Categories**, clear
   **Room** and leave **Only the selected elements** clear (all of the view), **Leader** clear, **OK**. The two other doors get tags (**2**, **3**); the first is not tagged twice.
3. Choose **Room tag** and click in the Office, then in the Store. Each tag shows the room's name and number.
4. Select the Office's room tag and look at its **Type**: **Room tag: Name and number**. Its **Show area** is ticked, so
   the tag shows the area too; clearing it in the **Type editor** changes all room tags of that type.

A tag is not the element. Delete the Store's tag: the room is still there, with its name and number (select it).
Undo.

> **In BimApp this is called…** *Tag by Category* ("load the necessary tags for elements that need a tag" first, then
> "Highlight the element to tag, and click to place the tag"), *Tag All Not Tagged* (all objects in the current view
> or only the selected ones, one or several tag categories), and *Tag Room* ("Click in a room to place the room tag").
> "Rooms and room tags are separate but related BimApp components." A door tag shows "the value of the door’s Mark
> property"; a window tag shows the window's *Type Mark*.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

In this tool a window tag shows the window's **Mark** (our rule, bim/docs/behaviour-map.md §19); in BimApp it shows
*Type Mark* (A216 in sources.md).

> **In BimApp this is called…** To number doors and windows one by one, BimApp page on sequential tags says "The tags
> automatically number based on the Mark parameter for doors and windows." and, for windows only, "On the Properties
> Palette, change the tag from Type Mark to Mark." So a BimApp window tag starts on *Type Mark* and is switched to
> *Mark*; here it shows **Mark** from the start.
> https://example.invalid/removed-link

## 7. Numbers typed into the tags

1. Double-click the tag of the door at (300, 0): **The tag's values** opens. Set **Mark** to `D-01`, **OK**. (The
   same box is in the tag's properties.)
2. Select the door itself: its **Mark** is now **D-01**. The tag did not hold the number; it wrote it to the door.
3. Do the same for the other two tags: `D-02` (the interior door), `D-03`.
4. Type `D-01` into the third tag by mistake: the tool accepts it and shows a warning that the mark is already taken.
   Type `D-03` again.
5. Double-click the Office's room tag and set its **Number** to `101`, **OK**. The Store's: `102`. Select the rooms: their
   **Number** is 101 and 102.
6. Try to type `101` into the Store's tag: refused, because two rooms cannot share a number in this tool. Room numbers
   are unique; door marks only warn.

> **In BimApp this is called…** editing a parameter through the tag's label: if the label's parameter is editable,
> "the tag becomes a control when selected. Click the selected tag" and type (a label of several parameters opens
> *Change Parameter Values*). For a door's Mark, a duplicate is allowed: "BimApp warns you, but allows you to continue
> using it."
> https://example.invalid/removed-link
> https://example.invalid/removed-link

BimApp treats the two numbers alike: a room's Number "must be unique for each room in a project", yet "BimApp warns
you if the number is already used" and then lets you keep it (lesson 01's A70, opened again for this
lesson). Refusing a taken room number is this tool's own rule, kept from P1.

## 8. Save and make a PDF

**Save**. With the **Level 0** plan active, press **PDF**, keep **Level 0** ticked and press **Download PDF**: the plan
with its notes, tags and leaders is written to a PDF file. The IFC file (**Download IFC**) does not carry notes or tags: they belong to the drawing, not to the building
(bim/docs/ifc-map.md §8). The door marks and room numbers are in the IFC, because they are the elements' own values.

## What you learned

- A note's width comes from the box you drag; one click gives a note that does not wrap.
- A text type fixes size (on paper) and font; to change them for some notes, duplicate the type and assign it.
- Leaders point a note at what it is about; alignment and rotation place the text round its point.
- A tag shows an element's value and is not the element; editing the tag's text edits the element.
- Door marks are numbered by placement and a duplicate only warns; room numbers are unique here.

Next: recipes (2-how-to.md), the parameters (3-reference.md), why (4-explanation.md), the mirror task (5-mirror-task.md).
