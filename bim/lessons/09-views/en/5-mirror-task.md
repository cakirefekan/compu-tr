---
lesson: 09-views
kind: mirror-task
lang: en
title: "Mirror task: the same views in BimApp, then one PDF and a self-check"
objectives: [2.2.a, 2.2.b, 2.2.c, 2.2.d, 2.2.e, 2.2.f, 2.2.g, 2.2.h]
minutes: 60
tool: BimApp
export: pdf
check: self
---

# Mirror task: the same views in BimApp, then one PDF and a self-check

Make the tutorial's views (1-tutorial.md) in real BimApp, from your lesson 01 mirror-task model, and export them as one
PDF. A view is not in an IFC file (ifc-map.md §8), and whether BimApp PDF keeps text as text was not confirmed on a
page (behaviour-map.md §24), so the tool's checker cannot read this export: you check it yourself with the list at
the end.

Each step says what to do and how BimApp behaves, with Vendor help page (BimApp 2026 help, opened on 28 December
2026; sources.md). This lesson is independent of Vendor; BimApp is a trademark of Vendor. Without access to BimApp,
skip this task: the questions (questions.json) are answered without the software.

## Steps

1. **Start.** Open your lesson 01 mirror-task model (the walls on an 8 × 6 m grid, a door, a window, a room with its tag; if the room was placed without a tag, any
   annotation in the ground plan does for steps 9 and 10). In the
   Project Browser, find the plans, the elevations the template made and the 3D view.

2. **Plans (2.2.a).** View tab › Create › *Plan Views* › *Floor Plan*; in the *New Plan* dialog choose the ground
   level and clear *Do not duplicate existing views*, OK: a second plan of the level. Then *Reflected Ceiling Plan*
   for the ground level if the template has none. "A reflected ceiling plan's view direction is up from the cut
   plane."
   Create a Plan View: https://example.invalid/removed-link
   About the View Range: https://example.invalid/removed-link

3. **A section (2.2.b).** In the ground plan, View tab › Create › *Section*; click below the house on its middle
   line, then above it. With the section selected, drag the crop's controls: "The depth of the section view changes
   accordingly." Open it from the *Sections* group of the Project Browser. Rename it `L09 Section`.
   Create a Section View: https://example.invalid/removed-link
   About Section Views: https://example.invalid/removed-link

4. **An elevation (2.2.b).** In the ground plan, View tab › Create › *Elevation*; "Place the cursor near a wall, and
   click to place the elevation symbol." outside the wall with the door (Tab turns the arrowhead while you move).
   Rename the new view `L09 Elevation`.
   Create an Elevation View: https://example.invalid/removed-link
   About Elevation Views: https://example.invalid/removed-link

5. **A detail callout (2.2.c).** In `L09 Section`, View tab › Create › *Callout*; in the Type Selector "Detail View:
   Detail"; drag a box around the top of a wall. The new view is listed under *Detail Views*; rename it `L09 Detail`.
   About Callout Views: https://example.invalid/removed-link
   About Callout Types: https://example.invalid/removed-link
   Create a Detail View: https://example.invalid/removed-link

6. **A drafting view and a reference (2.2.d, 2.2.c).** View tab › Create › *Drafting View*; "enter a value for Name,
   and select a value for Scale.": `L09 Drafting`, 1:10. Draw three detail lines in it (Annotate tab › Detail Line).
   Then in the ground plan start *Callout* again, select *Reference Other View* on the Reference panel, choose
   `L09 Drafting`, and drag a box. No new view is made.
   Drafting Views: https://example.invalid/removed-link
   Create a Drafting View: https://example.invalid/removed-link
   About Referencing a Callout View: https://example.invalid/removed-link

7. **A section box (2.2.e).** Open the default 3D view. "On the Properties palette, under Extents, select the Section
   Box option." Select the box and drag its top control down to about 1.5 m above the ground level.
   Change the Extents of a 3D View: https://example.invalid/removed-link

8. **A camera (2.2.f).** In the ground plan, View tab › Create › 3D View drop-down › *Camera*. "Click in the drawing
   area to place the camera." outside one corner, then click the target inside the house. BimApp names it 3D View1;
   rename it `L09 Camera`.
   Create a Perspective 3D View: https://example.invalid/removed-link
   Create an Orthographic 3D View: https://example.invalid/removed-link

9. **Crop (2.2.g).** Open the second ground plan from step 2. In its properties tick *Crop View* and *Crop Region
   Visible*; drag the crop so that only half the house shows. Tick *Annotation Crop* and watch the room's tag: if the
   annotation crop touches it, it disappears entirely.
   About the Crop Region: https://example.invalid/removed-link
   View Properties: https://example.invalid/removed-link

10. **Duplicates (2.2.h).** Right-click the first ground plan in the Project Browser, *Duplicate View* › *Duplicate*:
    no tag in the copy ("without the annotation and detailing items."). Again › *Duplicate with Detailing*: the tag is
    copied. Again › *Duplicate as Dependent*: change the primary's scale and see the dependent follow. Rename the three
    `L09 Plain`, `L09 Detailing`, `L09 Dependent`.
    Duplicate Views: https://example.invalid/removed-link
    Dependent Views: https://example.invalid/removed-link

11. **Export one PDF.** File tab › Export › PDF; *Selected views/sheets*; select the ground plan, the ceiling plan,
    `L09 Section`, `L09 Elevation`, `L09 Detail`, `L09 Drafting`, the cropped plan, the 3D view with its section box,
    `L09 Camera`, `L09 Plain`, `L09 Detailing` and `L09 Dependent`; under File Name select "Combine selected views and
    sheets into a single PDF file"; name it `L09-<your name>.pdf`.
    Export a PDF File: https://example.invalid/removed-link

## Self-check (open the PDF and tick each line)

- [ ] There is one page per view: twelve pages.
- [ ] The floor plan shows the walls cut (heavy) and the door's swing; the ceiling plan shows the door only as a gap.
- [ ] `L09 Section` shows the two walls the line crosses as cut, the floor slabs, and the level lines with their names.
- [ ] `L09 Elevation` shows the wall with the door straight on, nothing cut.
- [ ] `L09 Detail` is at a larger scale than the section and shows the wall's layers.
- [ ] `L09 Drafting` shows only your three lines: no walls.
- [ ] The ground plan with the reference callout shows its box; no new view was made for it (the Project Browser has
      no new detail view from step 6).
- [ ] The 3D page is cut open by the section box at about 1.5 m.
- [ ] `L09 Camera` is a perspective from outside the corner.
- [ ] The cropped plan shows only half the house, and no tag is cut in half.
- [ ] `L09 Plain` has no room tag; `L09 Detailing` has it.
- [ ] `L09 Dependent` has the scale you gave its primary in step 10.

If a line is not ticked, the step named on it is where to look again.
