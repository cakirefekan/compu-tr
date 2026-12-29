# The BIM path's lessons (P1, P2a, P2b)

Lessons for learn.compu.tr's BIM path, in Turkish and English, each in the Diátaxis parts (tutorial in bim.compu.tr,
how-to, reference, explanation), a mirror task in BimApp that ends in an IFC4 export checked by the tool's checker,
and questions answered without the software. Objective ids and our short paraphrases: bim/docs/objectives.json
(from the CertBody CERTU objectives PDF). Every statement about BimApp, the objectives or IFC4 comes from a page listed
in the lesson's sources.md, with its URL and a short quote; what could not be confirmed is listed there as UNVERIFIED
and is not taught.

| Lesson | Topic | Objectives it teaches |
|---|---|---|
| 01-levels-types | levels, grids, wall types and layers, walls, floor, doors and windows, rooms | 1.1.a, 1.1.b, 1.2.a, 1.2.b, 1.3.a, 1.3.d (pick walls), 1.5.a, 1.5.b, 1.7.a–c, 2.1.a, 2.1.b, 2.4.a–c |
| 02-openings-ceilings-components | a wall opening, a shaft, a ceiling, furniture; arcs and keys (practice) | 1.2.c, 1.3.b, 1.4, 1.3.d |
| 03-roofs-attach | a footprint roof made gable, walls attached to it and to a floor | 1.3.c, 1.1.c, 1.3.d |
| 05-columns-edit | a column family loaded, columns on grids, copy, rotate, move | 2.4.a, 2.4.b, 1.5.c, 1.8.a |
| 06-stairs-ramps-railings | a straight stair, a ramp (by its run and by its boundary), railings | 1.6.a, 1.6.b, 1.6.c |
| 07-rooms-materials | room separation lines, a wall layer's material, a door's material | 1.7.d, 2.4.d, 2.4.b (and 1.7.c in the mirror task) |
| 08-modify-tools (P2a) | trim/extend, align, offset, mirror, split, arrays, scale, pin, paste aligned | 1.8.b–1.8.h |
| 09-views (P2a) | plans, ceiling plans, sections, elevations, callouts, drafting, 3D, cameras, crop, duplicates | 2.2.a–2.2.h |
| 10-view-display (P2a) | scale, detail, style, visibility, temporary hide/isolate, templates, underlay, view range | 2.3.a–2.3.c |
| 11-text-tags (P2a) | text notes and types, leaders, alignment, model text, tags, Tag all, room tags, numbers in tags | 3.1.a–3.1.e, 3.2.a–3.2.d |
| 12-dimensions-details (P2a) | five kinds of dimension, locks, EQ, dimension types, witness lines, detail items | 3.3.a–3.3.d, 3.5 |
| 13-schedules (P2a) | door and window schedules, fields, filter, sort/group, itemize, totals, data typed in cells | 3.4.a–3.4.c |
| 14-sheets (P2b) | sheets, title blocks and project information, views placed and adjusted (size, title, extension line, viewport types, activation), revisions with clouds and tags, a sheet list, one PDF | 3.6.a, 3.6.b |
| 15-capstone (P2b) | one small house end to end in BimApp, from levels to a sheet set: IFC4, a schedule and a PDF checked | practice across the three domains (28 objectives named) |

**There is no lesson 04.** The numbers were given before writing, to two authors working in parallel (01–03 and
05–07). A pilot student takes them in the order 01, 02, 03, 05, 06, 07. They are not renumbered yet because the
numbers are also in the question ids (L05-…), the type codes students type (L05-COL, L06-RAIL, L07-WALL), the
fixtures and the checker; renumbering is left for after the pilot, in one change.

## P1's done bar, and where each objective stands

The bar: every in-P1 objective can be done in the tool, and has a lesson, a mirror task and at least four questions.
bim/tests/lesson-coverage.test.mjs checks the last three from the lessons' front matter and questions.json files
(and the tool side is bim/tests/objectives.test.mjs with bim/tests/coverage.json). "Mirror" is the lesson whose
mirror task does it; *(nc)* marks a mirror step that is not checked because an IFC file cannot show it.

| Objective | Tutorial | Mirror task, what the checker sees | Questions |
|---|---|---|---|
| 1.1.a walls, location line | 01 | 01: wall type, layers, four walls | 4 (01) |
| 1.1.b base and top constraints | 01 | 01: the one wall at +3.60 | 4 (01) |
| 1.1.c attach top or base | 03 §4–5 (several walls at once) | 03: two walls 300 cm, two under the roof (400–560 cm) | 7 (03) |
| 1.2.a door/window types | 01 | 01: door and window filling openings | 4 (01) |
| 1.2.b level, facing, sill/head | 01 | 01: sizes (warning) | 4 (01) |
| 1.2.c wall openings and shafts | 02 §3–4 | 02: one empty opening voiding a wall, its size, the shaft (all warnings) | 9 (02, 01) |
| 1.3.a floors | 01, 02 §2 | 01, 02, 03: IfcSlab | 4 (01) |
| 1.3.b ceilings, automatic or sketched | 02 §5 | 02: one IfcCovering (error); CEILING, lower face 260 cm (warnings); step 5 a sketched ceiling (*Sketch Ceiling*) *(nc)* | 7 (02) |
| 1.3.c footprint roofs, slope edges, overhang | 03 §2–3 | 03: one IfcRoof (error); GABLE_ROOF, PitchAngle 30° (warnings) | 9 (03) |
| 1.3.d sketch tools and keys | 01 (pick walls, chain), 02 §1–2 (rectangle, polygon), **02 §8 (arcs, Shift, Tab, Esc, Space, Keys)**, 03 §2–3 (pick walls, to core, Shape block) | 02 step 8 *(nc)*: arc with a typed radius, Shift, Tab, Esc; 01 step 5 *(nc)*: Pick Lines (a grid on a wall); 03 step 1 *(nc)*: Extend into wall (to core); 03: picked walls | 9 (02, 03) |
| 1.4 place a component | 02 §6 | 02: two IfcFurniture, one on each storey (error) | 6 (02) |
| 1.5.a grid lines | 01 | 01, 05: grid axes (warning) | 4 (01) |
| 1.5.b rename a grid | 01, 05 | 01, 05 (warning) | 4 (01) |
| 1.5.c columns on a grid | 05 | 05: 6 columns of L05-COL, spacing, section, height, turn; step 7 Moves With Grids *(nc)* | 5 (05) |
| 1.6.a straight stairs, runs and landings | 06 §2–3 | 06: one stair, 17 risers, its rise; step 4 a landing by Pick Two Runs *(nc)* | 7 (06) |
| 1.6.b ramps by a run or a boundary | 06 §4 (run), **06 §4.5 (boundary)** | 06: one ramp, its rise; step 5 looks at where a boundary is edited *(nc)* | 8 (06) |
| 1.6.c railings: sketch, on a stair/ramp, edit the path | 06 §5–7 | 06: 5 railings of L06-RAIL, their height | 7 (06) |
| 1.7.a place a room, tagged or not | 01 | 01: rooms, names, areas | 4 (01) |
| 1.7.b rename a room | 01 | 01: room names | 4 (01) |
| 1.7.c room bounding | 01 | **07 step 9** *(nc)*: a wall's Room Bounding cleared and set again | 4 (01) |
| 1.7.d room separation lines | 07 | 07: two rooms whose areas need the line at 6 m | 7 (07) |
| 1.8.a move, copy, rotate | 05 (and 07: a separation line moved) | 05: spacing from copies, one turn; the move is undone | 6 (05) |
| 2.1.a add a level | 01 | 01: storeys | 4 (01) |
| 2.1.b edit a level | 01 | 01: storey elevations | 4 (01) |
| 2.4.a load families | 05 | 01, 05: a column family | 5 (05, 01) |
| 2.4.b system, loadable, in-place | 05, 07 explanation | **05 step 8** *(nc)*: the Project Browser's families, what Load Family can load | 7 (05, 01) |
| 2.4.c duplicate, rename, change a type | 01 (05, 06, 07 again) | 01, 05, 06, 07: type codes | 12 (01) |
| 2.4.d another material for an element or a part | 07 | 07: the interior layer's material (error), the door's material (warning) | 7 (07) |

Questions in all: 166. Every question names its objective, its source row (sources.md#A…, or an IFC or behaviour-map
section) and, where its answer goes beyond the page, says that it is the lesson's own reasoning.

## P2a's done bar, and where each objective stands

The bar (bim/docs/p2a-spec.md): every P2a objective can be done in the tool's interface (a kernel test and a browser
check in bim/tests/coverage.json, held by bim/tests/objectives.test.mjs), and has a lesson, a mirror task in the other
program that ends in an export (IFC4 for model changes, a PDF or a schedule's text file for views, annotation and
schedules) read by a checker where one is feasible, else a self-check list, and at least four questions.
bim/tests/lesson-coverage.test.mjs checks the lesson side for P1 and P2a together. The bold words of the P2a tutorials
and how-tos are the tool's own (bim/tests/lesson-p2a-words.test.mjs); bim/tests/bench/lessons-p2a-tutorials.mjs follows
the tutorials' main steps through the interface. (This table replaces the two authors' coverage-p2a-a.md and
coverage-p2a-b.md.)

| Objective | Tutorial | Mirror task: export, check | Questions | Tool: kernel, browser |
|---|---|---|---|---|
| 1.8.b trim/extend | 08 §2, §4 | 08: IFC4, checker: corners, inner wall to both walls, offset copy to the top wall | 4 | modify.test, bench modify |
| 1.8.c align, offset | 08 §3, §4 | 08: IFC4, checker: inner wall on grid 2, copy 2 m right; align lock *(nc)* | 6 | modify.test, dim-constraints.test, bench modify |
| 1.8.d mirror | 08 §5 | 08: IFC4, checker: column and arm symmetric about y = 3 m; turns (warning) | 4 | modify.test, bench modify |
| 1.8.e split, gap | 08 §6 | 08: IFC4, checker: 2 cm gap; a split without gap | 4 | modify.test, bench modify |
| 1.8.f arrays | 08 §7 | 08: IFC4, checker: 5 columns 3 m apart; 6 on a 2 m circle, 60° apart | 5 | modify.test, bench modify |
| 1.8.g scale | 08 §8 | 08: IFC4, checker: the 3 m wall now 6 m | 4 | modify.test, bench modify |
| 1.8.h pin, paste aligned | 08 §9, §10 | 08: IFC4, checker: two walls on the upper storey at the same plan place; pin *(nc)* | 4 | modify.test, bench modify |
| 2.2.a floor, ceiling plans | 09 §2 | 09: PDF, self-check | 4 | views-model.test, bench views |
| 2.2.b sections, elevations | 09 §3 | 09: PDF, self-check | 4 | views-model, views-render.test, bench views |
| 2.2.c callouts | 09 §4, §5 | 09: PDF, self-check | 5 | callouts.test, bench views |
| 2.2.d drafting views | 09 §5 | 09: PDF, self-check | 4 | views-model.test, bench views |
| 2.2.e 3D, section box | 09 §6 | 09: PDF, self-check | 4 | view3d-props.test, bench views |
| 2.2.f cameras | 09 §7 | 09: PDF, self-check | 4 | view3d-props.test, bench views |
| 2.2.g crop | 09 §8 | 09: PDF, self-check | 5 | views-render.test, bench views |
| 2.2.h duplicates | 09 §9 | 09: PDF, self-check | 4 | duplicate.test, bench views |
| 2.3.a view properties, hide/isolate, templates | 10 §1–§4 | 10: PDF, self-check (temporary states are not printed, as quoted) | 13 | templates, overrides.test, bench display |
| 2.3.b underlay | 10 §5 | 10: PDF, self-check | 4 | views-render.test, bench display |
| 2.3.c view range | 10 §6 | 10: PDF, self-check | 5 | view-range.test, bench display |
| 3.1.a text, model text, box, rotation | 11 §2, §4.5, §5 | 11: PDF, self-check | 4 | text.test, bench annot |
| 3.1.b assign a text type | 11 §3.3 | 11: PDF, self-check | 4 | text.test, bench annot |
| 3.1.c duplicate a text type | 11 §3 | 11: PDF, self-check | 5 | text.test, bench annot |
| 3.1.d leaders | 11 §4.2–3 | 11: PDF, self-check | 4 | text.test, bench annot |
| 3.1.e alignment | 11 §4.4 | 11: PDF, self-check | 4 | text.test, bench annot |
| 3.2.a tag by category | 11 §6.1 | 11: PDF, self-check | 4 | tags.test, bench annot |
| 3.2.b tag all | 11 §6.2 | 11: PDF, self-check | 4 | tags.test, bench annot |
| 3.2.c room tags | 11 §6.3–4 | 11: PDF, self-check | 4 | tags.test, bench annot |
| 3.2.d numbers in tags | 11 §7 | 11: two schedule TXT files, **checker** (door marks, room numbers); PDF self-check | 5 | tags.test, lesson-p2a-b-tool.test, bench annot |
| 3.3.a five kinds of dimension | 12 §2–5 | 12: IFC4, **checker** (the typed 14 m); PDF self-check | 5 | dims.test, bench annot |
| 3.3.b lock, EQ | 12 §2–4, §9 | 12: IFC4, **checker** (equal bays, the locked 1 m); PDF self-check | 6 | dim-constraints.test, bench annot |
| 3.3.c dimension types | 12 §6 | 12: PDF, self-check | 4 | dims.test, bench annot |
| 3.3.d witness lines | 12 §7 | 12: PDF, self-check | 4 | dims.test, bench annot |
| 3.5 detail items | 12 §8 | 12: PDF, self-check | 6 | detail.test, bench annot |
| 3.4.a door and window schedules | 13 §4, §7 | 13: two TXT files, **checker** | 4 | schedules.test, lesson-p2a-b-tool.test, bench schedules |
| 3.4.b fields, filter, sort/group, itemize | 13 §4–6 | 13: TXT, **checker** (columns, filter, order, collapsed rows) | 7 | schedules.test, bench schedules |
| 3.4.c data typed in a schedule | 13 §7 | 13: TXT, **checker** (marks W-01…W-04 typed in cells) | 5 | schedules.test, lesson-p2a-b-tool.test, bench schedules |

*(nc)*: not checked: an IFC file does not carry it (ifc-map.md §8). Questions for P2a: 166 (08: 31, 09: 34, 10: 22,
11: 38, 12: 25, 13: 16), at least two scenarios per lesson; their answers are spread over the four positions
(lesson-p2a-a-contract and lesson-p2a-b-lessons tests).

What the checkers can and cannot see: views and view settings are not in IFC and whether the other program's PDF keeps
text as text is UNVERIFIED (behaviour-map §24), so lessons 09 and 10 end in a self-check list. Lesson 12's dimensions
are not in IFC, but their effect is: where the walls stand (the checker reads relative positions only, since which
walls move when EQ is first clicked is UNVERIFIED). Lessons 11 and 13 read the schedules' own text; the reader skips
title rows, strips units and accepts mm, cm or m. No file exported by the other program has been checked yet: every
fixture is hand-written, and the tool's own exports pass (lesson-p2a-a-kernel.test, lesson-p2a-b-tool.test). Keep the
pilot's first exports as fixtures and revisit the warnings.

Where a lesson follows the tool and not the other program's way (each lesson's README, "The tool and this lesson"): a
3D section box set by numbers, boxes made by two clicks, a witness line moved by two clicks, a dimension's value, lock
and EQ in its properties, Properties… of a schedule applied at once, several trims one click at a time, a radial
array's angle typed after its centre. The Turkish word for a view is "görünüm" and for an elevation "görünüş"
(strings.js, settled in P2a).

## P2b's done bar ("CERTU-ready"), and where each objective stands

The bar (bim/docs/p2b-spec.md, the team plan's P2b row): 3.6.a and 3.6.b can be done in the tool's interface (a kernel
test and a browser check each in bim/tests/coverage.json), each has a tutorial, a mirror task and at least four
questions; and then every one of the 65 objectives of bim/docs/objectives.json is green. **One test asserts the whole
bar**: the CERTU-ready part of bim/tests/objectives.test.mjs requires, for each of the 65, a kernel test and a browser
check (coverage.json), a tutorial, a mirror task and at least four questions (bim/tests/lesson-bar.mjs, which
bim/tests/lesson-coverage.test.mjs uses too). Lesson 04 does not exist: a folder 04-… is not counted, so no objective is
green through it. It holds.

| Objective | Tutorial | Mirror task: export, check | Questions | Tool: kernel, browser |
|---|---|---|---|---|
| 3.6.a place and adjust a view on a sheet (i. size, ii. title and extension line, iii. activate/deactivate) | 14 §5–§8 | 14 steps 3–6 (drag from the Project Browser and Place View; crop or Size Crop; Title on Sheet, the line, a viewport type without the line; Activate View, a note, deactivate): sheet list TXT, **checker**; sheets PDF, **checker** (2 pages, A3: a warning) and the self-check list | 11 | sheets-model, sheets-frame, sheets-render, sheets-pdf.test, bench sheets |
| 3.6.b enter information on a title block | 14 §2, §4 | 14 steps 1–2 (Project Information; Drawn By typed on the sheet's placeholder text on A101 and in the Properties palette on A102): sheet list TXT, **checker** (numbers, names, Drawn By; Current Revision a warning); PDF self-check (both Drawn By values, the project fields on both sheets) | 5 | titleblock, revisions, sheetlist.test, lesson-p2b-tool.test, bench titleblocks |

Lesson 14 has 22 questions: 11 for 3.6.a, 5 for 3.6.b, and 6 on the plan's P2b row (the sheet's Scale, changing the
title block, revisions, the sheet list, PDF export) marked with a `topic`; those are not counted for an objective and the
practice exam does not draw them (facts review P8). Its options are written so that the right one is not the longest
(bim/tests/exam.test.mjs caps it). bim/tests/bench/lessons-p2b.mjs follows the tutorial's main steps through the
interface and runs the tool's own sheet list and PDF through the check page.

**The capstone (15)** is one house done end to end in real BimApp: each step names the earlier mirror-task step it
repeats, so it teaches nothing new and carries no Vendor link of its own. It ends in three files the existing checkers
read through one entry point (checks-p2b.js `checkLessonP2b`: ifccheck.js `checkLesson` with lessons 02's and 03's
checks, checks-p2a-b.js `checkSchedule`, `checkSheetPdf`). Its IFC and TXT fixtures are the tool's own export of the
house (bim/tests/lesson-capstone.test.mjs); they hold because a new project's ids did not move in P2b (the default
revision is `r0`, outside the id counter).

**The practice exam** (bim/lessons/exam/, built by bim/lessons/build-exam.mjs from every questions.json) draws a timed
or untimed round: one question per objective (65), two (130), or half the objectives with each domain in proportion to
its number of objectives (33). Each round shows every question's options in its own shuffled order (seeded), so the
stored position of the right answer is no cue. It is lesson material and lives with the lessons, not under bim/public:
its questions name the other program, and nothing on the tool's site may (brand rule; bim/tests/brand.test.mjs now has
no exception). It is a knowledge check of what the lessons teach, not the exam: the page says so, and does not claim the
exam's format, length or time, nor that it is taken in the software (not confirmed, team/bimapp-plan.md §1).

### Open after P2b (known, not hidden)

- **No file exported by the other program has been run through the checkers yet**: lesson 14's sheet list TXT is
  hand-written, its PDF and the capstone's PDF were written by the tool, the capstone's IFC and TXT are the tool's export.
  The PDF reader handles page trees, inherited MediaBoxes, /Rotate, compressed object streams and incremental updates,
  but has not met a real export. The pilot's first exports become fixtures (with lesson 04's pilot).
- **The length cue in lessons 01–14: closed (O-Q, then the integration's facts review, 2026-12-29).** The options
  were rewritten question by question against each lesson's sources, in both languages. The review found that a
  strict "longest" let exact ties through and that the cue had moved to "second longest"; 103 more distractors (43
  questions in lessons 03 and 06–14, TR and EN) were lengthened (each still plainly wrong, no new claim about BimApp), and
  `bim/tests/length-cue.test.mjs` now counts a tie against the bank and caps, per bank and language: the right option
  clearly longest (over 1.15 × the next) at 10 %, longest or tied at 40 %, among the two longest at 60 %, second
  longest at 40 %, shortest or tied at 40 % (random four options: 25 %, 50 % for the two longest). Lessons 01–03 stored
  most answers in positions 0 and 1; their options are now reordered (the same in both languages) and the test also
  caps any one stored position at 40 % of a bank.
- **Lesson 01's near-duplicate questions: closed (O-Q).** Twelve were replaced by distinct questions about behaviour,
  each from a 2026 page opened again (L01-35, -36, -37, -41, -42, -44, -50, -53, -58, -60, -61, -63); every objective
  keeps at least 4 counted questions. L12-24 and L13-13 no longer rest on unverified behaviour (U55, U54).
- **Exam readiness beyond the objectives** (CERTU audit; both pages opened again on 2026-12-29): the objectives PDF
  (B301) says a certificate has "approximately 150 hours of instruction and hands-on experience"; CertBody
  BimApp page (https://example.invalid/removed-link)
  recommends 50 hours of hands-on experience and says the exam "includes multiple-choice and performance-based
  questions". The path's tutorials and mirror tasks add up to about 25 hours; the banks are multiple-choice only.
  Navigating BimApp interface, a stated prerequisite, is assumed, not practised. These are the course's limits, said
  here plainly; they are not objectives of the list.
- **Sub-clauses taught in the tool but not practised in BimApp** (CERTU audit; revised 2026-12-29): 1.3.d Alt and PageUp
  stay UNVERIFIED (searched again: the only 2026 meaning of Alt found is the ribbon keytips) and are not taught; 1.6.b a
  ramp by its boundary has no BimApp mirror step, because no 2026 page gives the Boundary and Riser steps (the mirror
  task only finds where a ramp's boundary is edited). Now practised in BimApp, as steps the checker does not see:
  1.3.d Pick Lines (01 step 5) and Extend into wall (03 step 1), 1.3.b a sketched ceiling (02 step 5), 1.6.a a landing
  by Pick Two Runs (06 step 4), each with its quote in the lesson's sources.md. **Still open**: 1.6.b (no 2026 page
  gives the steps) and Alt/PageUp (no page says what they do).
- **Diataxis (P1 facts item P12): closed for lessons 01–07 (O-L).** Stale and explanatory lines were taken out of the
  how-to pages of 01, 03 and 07; new BimApp facts went into the reference and explanation pages.
- **BimApp facts settled on 2026-12-29** (bim/docs/verify-2026-12-29.md) and now in the lessons, with what the tool does
  differently: a level's deletion (01), Duplicate giving the new type to the selection (01), a layer's priority apart
  from its function in 2026 (01), curved walls (02), several attach hosts (03), dragging joined walls (05), ramp
  landings (06), Redundant Room (07), Trim/Extend by a box and remembered Modify settings (08), dependent views,
  section box handles, camera names (09), detail levels, underlay selection, template Include (10), view-specific
  notes, window tags and Type Mark, 2D elements in IFC (11), witness lines, dimension text, EQ anchors (12), schedule
  filters (13), clouds on sheets, sheet lists, Zoom 100 %, Pan Active View, Preserve Title Position (14). Since O-T the
  tool matches BimApp in several of them, and the lessons now say so: Duplicate gives the new type to the selection
  (01, 07, 11, 14), a wall drawn as an arc is one curved wall (02), a wall's top attaches to several hosts (03), joined
  walls follow a moved or dragged wall and Move has Disjoin (05), a redundant room has no area (07), Trim/Extend
  multiple takes a box (08), the section box has drag controls (09), witness lines cycle and move by their control and
  a dimension's text is dragged and reset (12).
- **Still UNVERIFIED** (bim/docs/verify-2026-12-29.md part B, searched again; not taught as fact, not built on, not an
  error in a checker): Alt and PageUp while sketching, the direction of a typed Rotate angle, whether array Number
  counts the original, Mirror Copy's default, the metric Joint Gap range, Tab in Align, how a ramp landing is drawn and
  the ramp Boundary/Riser steps, PDF text kept as text, a zoom in the PDF setup, the default revision sequences and
  per-scheme counting, the default sheet number and name, whether the Views dialog lists placed views, a viewport's
  detail number, project-information placeholders, the scale-to-detail-level table, view range defaults, the camera's
  eye height, default view names, Then-by levels, the full list of filter operators, whether a cell edit writes the
  element's parameter, tags editing type parameters, the default room tag, which references move when EQ is first
  clicked, a locked wall following a typed move, radial dimensions on detail arcs, formula function case, hosted
  elements deleted with their wall, Moves With Grids' default, and what BimApp writes to IFC (sheets, revisions,
  dimensions, tags, element forms). The ones marked "needs BimApp" there wait for the pilot's exports.
- **Needs the student pilot or a real BimApp export, so still open**: real exports as checker fixtures (and the IFC
  forms BimApp writes), lesson 04, the hours spent in BimApp, and the exam's performance-based format.

## Checking a mirror task

In the browser: bim/public/app/check/index.html (on bim.compu.tr, `app/check/?lesson=NN`). The student chooses the
lesson and drops the IFC file (or, for lessons 11 and 13, a schedule's text file; for 14 the sheet list's text or the sheets' PDF; for 15 any of its three files); the file does not leave the computer. The page's lesson list and expectations are in
app/check/lessons.js and must equal each lesson's expect.json (bim/tests/lesson-checkpage.test.mjs). In node, from a
clone: `node bim/lessons/NN-…/check.mjs file.ifc [tr|en]`. Both run the same functions (ifccheck.js `checkMirror`,
`checkLesson`; checks-b.js `checkLessonB`; checks-p2a-a.js `checkLessonP2aA`; checks-p2a-b.js `checkLessonP2aB`; checks-p2b.js `checkLessonP2b`, which answers a PDF with a Promise). Errors fail the task; warnings (!) do not.

No IFC file exported by BimApp has been run through the checks yet. What depends on how BimApp writes IFC (wall
openings, shafts, roof form and pitch, railings per host, stair property sets, door materials) is a warning; the
pilot's first exports should be kept as fixtures and the warnings revisited.

## Tool gaps the lessons found, and what became of them

From lessons 02–03 (author A) and 05–07 (author B), after the merge of P1b:

| Gap | Status |
|---|---|
| A1 automatic ceiling stopped at room separation lines (BimApp "ignores room separator lines") | **closed**: the ceiling's loop uses walls only (evaluate.js `wallBoundaryAt`); rooms still stop at the lines |
| A2 arcs, Shift, Tab chains | **closed** in P1b (start-end-radius arc, Shift, Tab, pick lines); taught in lesson 02 §8 |
| A3 attach several walls at once | **closed**: the Attachment block works on a selection of walls |
| A4 attachment lists showed internal ids ("Roof e57") | **closed**: entries read "Roof: Family: Type (Level)" |
| A5 walls of the level below not pickable in the upper plan (From walls) | **closed**: drawn faintly and pickable in the floor and roof From walls mode; lesson 03 still works in the lower plan, which also works |
| A6 a wall opening's place along its wall could not be typed | **closed**: **Along the wall** in the Shape block (doors and windows too); lesson 02 step 3 uses it |
| B1 Rotate took no typed angle | **closed**: digits and Enter after the centre, counter-clockwise (direction is the tool's own rule) |
| B2 columns did not follow their grids | **closed**: **Moves with grids** on columns (on by default) |
| B3 materials could not be duplicated or renamed | **closed**: ⧉ duplicate, ✎ rename and a colour in the project tree's Materials |
| B4 no instance material | **closed**: a loadable family's material parameter can be made an instance parameter (type editor, family tab) |
| B5 two rooms in one region gave no warning | **closed**: "Another room is in the same enclosed region" on both. BimApp gives the area to one room and shows the others as "Redundant Room" (07 sources.md A61); since O-T the tool does too (the first placed keeps the area, the other shows "Redundant room" and has no area quantities in the IFC) |
| B6 ramps from a boundary with riser lines and landings | **partly**: a ramp by its boundary (straight rectangle) since P1b; BimApp Boundary and Riser tools and ramp landings are not built, and their steps are not on Vendor page (searched again 2026-12-29; that BimApp ramps can have landings is now verified, 06 sources.md A70) |

Closed by O-T (2026-12-29, each behaviour checked again on its 2026 page; bim/docs/p2b-spec.md §16): true curved
walls (one wall on an arc, in the model, plan, sections, 3D and IFC, where its axis is an IfcTrimmedCurve on an
IfcCircle; 02 A18); a joined wall following a moved or dragged wall, with Shift and Disjoin (05 A66–A68); several
attach hosts for a wall's top (03 A13); Duplicate giving the new type to the selection (01 A74); the section box's
drag controls (09 A152); Trim/Extend multiple by a box (08 A146); dragging a dimension's text and cycling or dragging
a witness line (12 A290, A239); a redundant room (07 A61).

Still not in the tool, and why: an arc wall's 3D body and IFC profile are faceted at 3° (the model keeps the arc);
Trim/Extend, Offset, Align and roofs from walls refuse an arc wall; old files keep their arcs as chains of straight
walls until **Make one arc wall** joins them (no automatic migration: a chain may be meant straight); arcs in floor,
ceiling, roof and railing sketches stay straight pieces of at most 15°; the base of a wall takes one floor; no leader
to a moved dimension text; a shared end of several selected walls is not dragged together; level editing in 3D (not
sensible here: levels are dragged in sections and elevations and typed in Levels and grids, and no 2026 page asks for
it); ramp landings and the Boundary/Riser steps, Alt and PageUp, the typed Rotate angle's direction (all still
UNVERIFIED, so not built); the window tag shows Mark (BimApp starts on Type Mark; lesson 11 says ours is our rule);
the optional rows of the verify table (deleting a level with its elements, a per-layer priority, Preserve Title
Position, a select-underlay toggle, Space while placing an element (Rotate During Placement), remembered Modify options, the IFC door OperationType, log/ln/exp
in formulas, which would change 3d.compu.tr's shared core).

After the integration's code review (2026-12-29; our rules in bim/docs/p2b-spec.md §16): a dimension to a straight
wall later made an arc no longer stops the plan from drawing (it gives no value until the wall is straight again); an
arc wall dragged or following a join keeps its turn and its doors keep their share of its length; the Move tool
keeping joins moves a wall next to a pinned one (the pinned wall keeps its place); an arc wall turns at most 270°; its
move control sits on the arc; one floor or ceiling over part of a wall attaches only that part, as BimApp page says
("only the overlapped part will attach to the floor").
