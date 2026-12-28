# The BIM path's lessons (P1, P2a)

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
| 1.3.b ceilings, automatic or sketched | 02 §5 | 02: one IfcCovering (error); CEILING, lower face 260 cm (warnings) | 7 (02) |
| 1.3.c footprint roofs, slope edges, overhang | 03 §2–3 | 03: one IfcRoof (error); GABLE_ROOF, PitchAngle 30° (warnings) | 9 (03) |
| 1.3.d sketch tools and keys | 01 (pick walls, chain), 02 §1–2 (rectangle, polygon), **02 §8 (arcs, Shift, Tab, Esc, Space, Keys)**, 03 §2–3 (pick walls, to core, Shape block) | 02 step 8 *(nc)*: arc with a typed radius, Shift, Tab, Esc; 03: picked walls | 9 (02, 03) |
| 1.4 place a component | 02 §6 | 02: two IfcFurniture, one on each storey (error) | 6 (02) |
| 1.5.a grid lines | 01 | 01, 05: grid axes (warning) | 4 (01) |
| 1.5.b rename a grid | 01, 05 | 01, 05 (warning) | 4 (01) |
| 1.5.c columns on a grid | 05 | 05: 6 columns of L05-COL, spacing, section, height, turn; step 7 Moves With Grids *(nc)* | 5 (05) |
| 1.6.a straight stairs, runs and landings | 06 §2–3 | 06: one stair, 17 risers, its rise | 7 (06) |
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

## Checking a mirror task

In the browser: bim/public/app/check/index.html (on bim.compu.tr, `app/check/?lesson=NN`). The student chooses the
lesson and drops the IFC file (or, for lessons 11 and 13, a schedule's text file); the file does not leave the computer. The page's lesson list and expectations are in
app/check/lessons.js and must equal each lesson's expect.json (bim/tests/lesson-checkpage.test.mjs). In node, from a
clone: `node bim/lessons/NN-…/check.mjs file.ifc [tr|en]`. Both run the same functions (ifccheck.js `checkMirror`,
`checkLesson`; checks-b.js `checkLessonB`; checks-p2a-a.js `checkLessonP2aA`; checks-p2a-b.js `checkLessonP2aB`). Errors fail the task; warnings (!) do not.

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
| B5 two rooms in one region gave no warning | **closed**: "Another room is in the same enclosed region" on both (the tool's own rule) |
| B6 ramps from a boundary with riser lines and landings | **partly**: a ramp by its boundary (straight rectangle) since P1b; BimApp Boundary and Riser tools and ramp landings are not built, and their steps are not on Vendor page |

Still not in the tool: true curved walls (arcs are kept as straight pieces of at most 15°), a joined wall's end
following when another wall's end is dragged (BimApp behaviour UNVERIFIED), level editing in 3D (sections and
elevations came with P2a), and any job for Alt or PageUp (no Vendor page says what they do while sketching).
