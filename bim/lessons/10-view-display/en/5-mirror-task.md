---
lesson: 10-view-display
kind: mirror-task
lang: en
title: "Mirror task: the same view display in BimApp, then one PDF and a self-check"
objectives: [2.3.a, 2.3.b, 2.3.c]
minutes: 45
tool: BimApp
export: pdf
check: self
---

# Mirror task: the same view display in BimApp, then one PDF and a self-check

Set the display of five plans in real BimApp, from your lesson 01 mirror-task model, and export them as one PDF. View
settings are not in an IFC file (ifc-map.md §8), so you check the PDF yourself with the list at the end
(behaviour-map.md §24).

Each step says what to do and how BimApp behaves, with Vendor help page (BimApp 2026 help, opened on 28 December
2026; sources.md). This lesson is independent of Vendor; BimApp is a trademark of Vendor. Without access to BimApp,
skip this task: the questions (questions.json) are answered without the software.

## Steps

1. **Five plans.** From the ground plan make four duplicates (*Duplicate View* › *Duplicate*, lesson 09) and name the
   five `L10 Scale`, `L10 Hidden`, `L10 Template`, `L10 Underlay` and `L10 Range`. For `L10 Underlay`, use the plan of
   the upper level instead.

2. **Scale and detail (2.3.a).** In `L10 Scale`, with nothing selected, set *View Scale* to 1:50 and *Detail Level* to
   Fine (Properties palette or the View Control Bar). Set *Visual Style* to Hidden Line.
   View Properties: https://example.invalid/removed-link
   Assign a View Scale: https://example.invalid/removed-link
   Specify the Detail Level for a View: https://example.invalid/removed-link
   Visual Styles: https://example.invalid/removed-link

3. **Hide a category, halftone an element (2.3.a).** In `L10 Hidden`, open Visibility/Graphics (VG), the model categories'
   tab, clear Doors. Right-click the window › *Override Graphics in View* › *By Element* › Halftone.
   Override Graphic Display of Element Categories: https://example.invalid/removed-link
   Override Visibility and Graphic Display of Individual Elements: https://example.invalid/removed-link
   Hide Elements: https://example.invalid/removed-link

4. **Temporary hide/isolate and reveal (2.3.a; not in the PDF).** In `L10 Hidden`, select a wall, View Control Bar ›
   Temporary Hide/Isolate › *Isolate Category*; note the border; *Reset Temporary Hide/Isolate*. Then *Reveal Hidden
   Elements*: the hidden doors show in colour, the rest in halftone; turn it off. "Temporary Hide/Isolate also does
   not affect printing."
   Temporarily Hide or Isolate Elements or Element Categories: https://example.invalid/removed-link
   Reveal and Unhide Hidden Elements: https://example.invalid/removed-link

5. **A template, assigned (2.3.a).** From `L10 Scale`: *Create Template from Current View*, name `L10 Plan 1:50`; in
   the template's properties clear *Include* for View Range. Select `L10 Template` in the Project Browser and, for
   *View Template* in the Properties palette, click the button in the Value column and choose `L10 Plan 1:50`. Its
   scale and detail level now "display in gray". Change the template's scale to 1:100 and see `L10 Template` follow;
   set it back to 1:50. Try *Temporary View Properties* › *Enable Temporary View Properties* on `L10 Template`, change
   the scale, then *Restore View Properties*.
   About View Templates: https://example.invalid/removed-link
   Assign a View Template: https://example.invalid/removed-link
   Create a View Template: https://example.invalid/removed-link
   Select a Temporary View Template: https://example.invalid/removed-link

6. **An underlay (2.3.b).** In `L10 Underlay` (the upper plan), Properties palette › *Range: Base Level*: the ground
   level; *Underlay Orientation*: Look Down. "The underlay displays in halftone in the plan view."
   Create an Underlay: https://example.invalid/removed-link

7. **The view range (2.3.c).** In `L10 Range`, *View Range* in the Properties palette: set the Cut Plane
   offset to 800 mm, below the window's sill (90 cm in lesson 01's tutorial): the window is no longer cut. Draw a 1.5 m garden wall through the room: "Walls
   shorter than 6 feet (or 2 meters) are not cut, even if they intersect the cut plane."
   About the View Range: https://example.invalid/removed-link

8. **Export one PDF.** File tab › Export › PDF; *Selected views/sheets*: the five `L10` views; "Combine selected views
   and sheets into a single PDF file"; name `L10-<your name>.pdf`.
   Export a PDF File: https://example.invalid/removed-link

## Self-check (open the PDF and tick each line)

- [ ] Five pages, one per `L10` view.
- [ ] `L10 Scale` is drawn at 1:50 (twice the size of `L10 Hidden` on paper) and its walls show their layers.
- [ ] `L10 Hidden` has no door; its window is pale; the walls are drawn normally.
- [ ] `L10 Template` is at the template's scale (1:50) and detail level.
- [ ] `L10 Underlay` shows the ground floor's walls pale under the upper floor.
- [ ] `L10 Range`: the wall with the window is drawn whole (no window cut), and the 1.5 m garden wall is drawn in
      projection lines, not as a cut wall.
- [ ] No page has a temporary hide/isolate border or a reveal colouring.

If a line is not ticked, the step named on it is where to look again.
