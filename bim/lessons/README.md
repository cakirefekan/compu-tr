# The BIM path's lessons (P1, P2a, P2b)

Lessons for learn.compu.tr's BIM path, in Turkish and English. Each lesson has the Diátaxis parts: a tutorial done in
bim.compu.tr, a how-to, a reference and an explanation, and questions answered without the software. Lesson 15, the
capstone, is one tutorial that repeats earlier steps on one house. The lessons teach the tool and general BIM ideas;
the curriculum's objectives, ids and wording are ours (bim/docs/objectives.json, ids K01.a … K18.b). Every statement
about the tool is the tool's rule (bim/docs/behaviour-map.md, bim/docs/ifc-map.md and the specs).

**Hidden by the user's choice (2026-12-29):** the practice exam (bim/lessons/exam/) keeps its files and tests, but
nothing links to it and no deploy serves it (it is not under bim/public; both wrangler configs serve `./public` only).

**The done bar (bim/tests/objectives.test.mjs with bim/tests/lesson-bar.mjs):** every objective of
bim/docs/objectives.json has a kernel test and a browser check (bim/tests/coverage.json), a tutorial whose front matter
names it, and at least four counted questions; the length and position cue tests (bim/tests/length-cue.test.mjs) and
TR/EN parity stay. bim/tests/lesson-coverage.test.mjs prints the counts.

| Lesson | Topic | Objectives its tutorial teaches |
|---|---|---|
| 01-levels-types | levels, grids, wall types and layers, walls, floor, doors and windows, rooms | K01.a, K01.b, K02.a, K02.b, K03.a, K03.d, K05.a, K05.b, K07.a–c, K09.a, K09.b, K12.c |
| 02-openings-ceilings-components | a wall opening, a shaft, a ceiling, furniture; arcs and keys | K02.c, K03.b, K03.d, K04 |
| 03-roofs-attach | a roof from walls made gable, walls attached to it and to a floor | K01.c, K03.c, K03.d |
| 05-columns-edit | a column family loaded, columns on grids, copy, rotate, move | K05.c, K08.a, K12.a, K12.b |
| 06-stairs-ramps-railings | a straight stair, a ramp (by its run and by its boundary), railings | K06.a, K06.b, K06.c |
| 07-rooms-materials | room boundaries, a wall layer's material, a door's material | K07.d, K12.b, K12.d |
| 08-modify-tools (P2a) | trim/extend, align, offset, mirror, split, arrays, scale, pin, paste aligned | K08.b–K08.h |
| 09-views (P2a) | plans, ceiling plans, sections, elevations, callouts, drafting, 3D, cameras, crop, duplicates | K10.a–K10.h |
| 10-view-display (P2a) | scale, detail, style, visibility, temporary hide/isolate, templates, underlay, view range | K11.a–K11.c |
| 11-text-tags (P2a) | text notes and types, leaders, alignment, model text, tags, Tag all, room tags, numbers in tags | K13.a–K13.e, K14.a–K14.d |
| 12-dimensions-details (P2a) | five kinds of dimension, locks, EQ, dimension types, witness lines, detail items | K15.a–K15.d, K17 |
| 13-schedules (P2a) | door and window schedules, fields, filter, sort/group, itemize, totals, data typed in cells | K16.a–K16.c |
| 14-sheets (P2b) | sheets, title blocks and project information, views placed and adjusted (size, title, extension line, viewport types, activation), revisions with clouds and tags, a sheet list, one PDF | K18.a, K18.b |
| 15-capstone (P2b) | one small house end to end in the tool, from levels to a sheet set: IFC4, a schedule and a PDF checked | practice across the three domains (28 objectives named) |

**There is no lesson 04.** The numbers were given before writing, to two authors working in parallel (01–03 and
05–07); a student takes them in the order 01, 02, 03, 05, 06, 07. They are not renumbered yet because the numbers are
also in the question ids (L05-…), the type codes students type (L05-COL, L06-RAIL, L07-WALL), the fixtures and the
checker; renumbering is left for later, in one change. A folder 04-… is not counted by the done bar.

## Questions

Every question names its objective and, where given, a `source` and a `map`: the section of bim/docs/behaviour-map.md
or bim/docs/ifc-map.md that states the tool's rule. A question whose answer is reasoning rather than a rule says so in
its `why` ("the lesson's reasoning"). Questions marked with a `topic` (lesson 14: the sheet's Scale, changing the title
block, revisions, the sheet list, PDF export) are not counted for an objective and the practice exam does not draw
them. The options are written so that neither the right option's length nor its stored position gives it away
(length-cue.test.mjs caps both per bank and language).

## The lesson file check

In the browser: bim/public/app/check/index.html (on bim.compu.tr, `app/check/?lesson=NN`), "Ders dosyası denetimi /
Lesson file check". The student does a lesson's tutorial in the tool, exports the file its last step names (the IFC
model, a schedule's text file, the sheet list's text or the sheets' PDF; for 15 any of its three files) and drops it on
the page; the file does not leave the computer. In node, from a clone: `node bim/lessons/NN-…/check.mjs file [tr|en]`.
Both run the same functions (ifccheck.js `checkTask`, `checkLesson`; checks-b.js `checkLessonB`; checks-p2a-a.js
`checkLessonP2aA`; checks-p2a-b.js `checkLessonP2aB`; checks-p2b.js `checkLessonP2b`, which answers a PDF with a
Promise). Errors fail the check; warnings (!) do not. The page's expectations are in app/check/lessons.js; lessons 08
and 11–15 take theirs from the checkers' `TASK_NN` constants (bim/tests/lesson-checkpage.test.mjs and the lessons'
check tests keep page, checker and check.mjs the same). The checkers read any IFC4 file; the tool's own exports pass
(lesson-p2a-a-kernel, lesson-p2a-b-tool, lesson-p2b-tool and lesson-capstone tests).

Lessons 09 and 10 end in a PDF of views, checked by a self-check list in the tutorial's last step: views and view
settings are not in IFC (ifc-map.md §8). Lesson 12's dimensions are not in IFC, but their effect is: where the walls
stand (the checker reads relative positions only). Lessons 11 and 13 read the schedules' own text; the reader skips
title rows, strips units and accepts mm, cm or m.

## Tool gaps the lessons found, and what became of them

From lessons 02–03 (author A) and 05–07 (author B):

| Gap | Status |
|---|---|
| A1 an automatic ceiling stopped at room boundaries | **closed**: the ceiling's loop uses walls only (evaluate.js `wallBoundaryAt`); rooms still stop at the lines |
| A2 arcs, Shift, Tab chains | **closed** in P1b (start-end-radius arc, Shift, Tab, pick lines); taught in lesson 02 §8 |
| A3 attach several walls at once | **closed**: the attachments (Constraints group) works on a selection of walls |
| A4 attachment lists showed internal ids ("Roof e57") | **closed**: entries read "Roof: Family: Type (Level)" |
| A5 walls of the level below not pickable in the upper plan (From walls) | **closed**: drawn faintly and pickable in the floor and roof From walls mode |
| A6 a wall opening's place along its wall could not be typed | **closed**: **Along the wall** in the Shape block (doors and windows too); lesson 02 step 3 uses it |
| B1 Rotate took no typed angle | **closed**: digits and Enter after the centre, counter-clockwise (the tool's rule) |
| B2 columns did not follow their grids | **closed**: **Moves with grids** on columns (on by default) |
| B3 materials could not be duplicated or renamed | **closed**: ⧉ duplicate, ✎ rename and a colour in the Project panel's Materials |
| B4 no instance material | **closed**: a loadable family's material parameter can be made an instance parameter (type editor, family tab) |
| B5 two rooms in one region gave no warning | **closed**: "Another room is in the same enclosed region"; the first placed keeps the area, the other shows "Redundant room" and has no area quantities in the IFC |
| B6 ramps from a boundary with riser lines and landings | **partly**: a ramp by its boundary (straight rectangle); boundary/riser sketching and ramp landings are not built |

Also closed (2026-12-29, bim/docs/p2b-spec.md §16): true curved walls (one wall on an arc, in the model, plan,
sections, 3D and IFC, where its axis is an IfcTrimmedCurve on an IfcCircle); a joined wall following a moved or
dragged wall, with Shift and Disjoin; several attach hosts for a wall's top; Duplicate giving the new type to the
selection; the section box's drag controls; Trim/Extend multiple by a box; dragging a dimension's text and cycling or
dragging a witness line; a redundant room.

Still not in the tool: an arc wall's 3D body and IFC profile are faceted at 3° (the model keeps the arc); Trim/Extend,
Offset, Align and roofs from walls refuse an arc wall; old files keep their arcs as chains of straight walls until
**Make one arc wall** joins them (a chain may be meant straight); arcs in floor, ceiling, roof and railing sketches
stay straight pieces of at most 15°; the base of a wall takes one floor; no leader to a moved dimension text; a shared
end of several selected walls is not dragged together; level editing in 3D (levels are dragged in sections and
elevations and typed in Levels and grids); ramp landings and boundary/riser sketching; deleting a level with its
elements, a per-layer priority, a select-underlay toggle, Space while placing an element, remembered Modify options,
the IFC door OperationType, log/ln/exp in formulas (which would change 3d.compu.tr's shared core). The window tag
shows Mark (lesson 11 says it is our rule).

After the integration's code review (2026-12-29; our rules in bim/docs/p2b-spec.md §16): a dimension to a straight
wall later made an arc no longer stops the plan from drawing (it gives no value until the wall is straight again); an
arc wall dragged or following a join keeps its turn and its doors keep their share of its length; the Move tool
keeping joins moves a wall next to a pinned one (the pinned wall keeps its place); an arc wall turns at most 270°; its
move control sits on the arc; one floor or ceiling over part of a wall attaches only that part.

## Open (known, not hidden)

- **Only hand-written fixtures and the tool's own exports have been run through the checkers**, and they pass. The PDF reader handles page trees, inherited MediaBoxes, /Rotate, compressed object streams and
  incremental updates. Keep real files students drop on the check page as new fixtures when they show a gap.
- **Lesson 04** (numbering, above) and the hours a student spends on the path are left for a student pilot.
- **Domain labels** (Modeling, Display, Documentation) are single words the exam's domain shares use; rename them in
  one change if they should differ.
