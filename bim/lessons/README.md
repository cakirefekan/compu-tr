# The BIM path's lessons (P1, P2a, P2b; level 1 from lesson 16; level 3 in lessons 18 and 25)

Lessons for learn.compu.tr's BIM path, in Turkish and English. Each lesson has the Diátaxis parts: a tutorial done in
bim.compu.tr, a how-to, a reference and an explanation, and questions answered without the software. Lesson 15, level 1's
final task (formerly called the capstone), is one tutorial that repeats earlier steps on one house; lessons 18 and 25
hold level 3: the capstone projects and the portfolio (which shows a brief's check report when a brief is chosen). The lessons teach the tool and general BIM ideas;
the curriculum's objectives, ids and wording are ours (bim/docs/objectives.json, ids K01.a … K21.r; level 1 is K19 and K20, level 3 is K21). Every statement
about the tool is the tool's rule (bim/docs/behaviour-map.md, bim/docs/ifc-map.md and the specs).

**Hidden by the user's choice (2026-12-29):** the practice exam (bim/lessons/exam/; the 65 objectives of P1, P2a and
P2b, not level 1's) keeps its files and tests, but nothing links to it and no deploy serves it (it is not under bim/public; both wrangler configs serve `./public` only).

**The done bar (bim/tests/objectives.test.mjs with bim/tests/lesson-bar.mjs):** every objective of
bim/docs/objectives.json has a kernel test and a browser check (bim/tests/coverage.json; an objective of knowledge only, `"concept": true`, has a test of its lesson's text and no browser check), a tutorial whose front matter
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
| 15-capstone (P2b; level 1's final task, formerly "capstone") | one small house end to end in the tool, from levels to a sheet set: IFC4, a schedule and a PDF checked | practice across the three domains (28 objectives named) |
| 16-openbim-ifc (level 1) | openBIM and IFC: the student's own IFC and a buildingSMART sample (IFC 4.3) read in the tool's IFC inspector: schema, spatial tree, counts, a wall's GlobalId, type, material, property sets; GlobalIds kept from export to export; ends in a self-check list | K19.a, K19.b, K19.c |
| 17-iso-19650 (level 1) | an introduction to ISO 19650 in our own words (the parts, roles, information requirements, the level of information need, the common data environment); a sheet moved through work in progress, shared and published, with the journal | K20.a, K20.b (knowledge only), K20.c |
| 18-capstone-projects (level 3) | capstone projects: four briefs of rising difficulty (a single-storey house; a two-storey house with a stair and a sheet set; a small office block with schedules, revisions and an information requirements table; a free brief), each with a requirement list the tool's capstone check reads (check/checks-capstone.js: the open project in the tool, or the whole delivery package on the check page), the change history (revisions, the journal, interim saves), a rubric with three routes of assessment (rubric.json) and the honest limit | K21.a, K21.b, K21.c (knowledge only) |
| 25-portfolio (level 3) | a portfolio from chosen projects (File › Portfolio): sheets, views, schedules, the IFC with its summary, a brief's check report (lesson 15's task or a lesson 18 brief, with the rubric's automatic evidence by criterion), the change history and a reflection, as one offline HTML file, a PDF and a zip of the open files; personal data kept out by default | K21.p, K21.q, K21.r (knowledge only) |

**There is no lesson 04.** The numbers were given before writing, to two authors working in parallel (01–03 and
05–07); a student takes them in the order 01, 02, 03, 05, 06, 07. They are not renumbered yet because the numbers are
also in the question ids (L05-…), the type codes students type (L05-COL, L06-RAIL, L07-WALL), the fixtures and the
checker; renumbering is left for later, in one change. A folder 04-… is not counted by the done bar.

## English terms (terms.json)

bim/lessons/terms.json is the path's glossary: for each concept the tool's Turkish word, the plain English term of the
trade (a general word, never a program's own menu name), the IFC class where there is one (IfcWall,
IfcBuildingStorey, IfcSpace …), a one-line meaning in each language in our own words, the strings.js keys the tool
shows it under, and a source (the IFC name, the tool's English word as a strings.js key, a part of the UK guidance on ISO 19650 for lesson 17's terms, or DOĞRULANMADI). Every page
of a lesson names its terms in the front matter (`terms: [ids]`, the same list on every page and in both languages, at
least three). The Turkish tutorial writes the English word after the term's first use: "duvar tipi (*wall type*)";
the English pages already use the words. In the Turkish interface the tool shows the English term in the hover hint
of its tools and in the tooltip of the properties panel's titles (app/terms.js, from app/terms-data.js, which
`node bim/tests/gen-terms.mjs` writes from terms.json). bim/tests/terms.test.mjs and bim/tests/bench/terms.mjs check
all of it; a new lesson needs its `terms:` too. The Turkish words want a professional's review (the roadmap's risk).
After the review of 2026-12-30: terms marked `review: true` have as their English only the word of the tool's English
interface; that the trade generally uses it is not shown by a primary source, so they want a professional's review
too before release. `ifcPredefined` gives an IFC class's predefined type (floor: IfcSlab FLOOR, landing: IfcSlab
LANDING, ceiling: IfcCovering CEILING) and `ifcWord` the IFC documentation's own word (instance: occurrence).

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
Promise). Lesson 18 has one entry per brief (`?lesson=18.1` … `18.4`) and takes the whole delivery package at once (several
files; checks-capstone.js `checkDeliverables`, a Promise); in the tool, **Capstone check** checks the open project. Errors fail the check; warnings (!) do not. The page's expectations are in app/check/lessons.js; lessons 08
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
  incremental updates. When a gap shows, make a new fixture by hand in the tool; files of students are never kept.
- **Lesson 04** (numbering, above) and the hours the path takes are left for an unrecorded try-out session
  (general observations about the tool only; nothing is recorded about any person: `bim/pilot/egitmen-rehberi.md`).
- **Domain labels** (Modeling, Display, Documentation) are single words the exam's domain shares use; rename them in
  one change if they should differ.
