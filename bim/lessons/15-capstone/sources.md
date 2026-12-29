# Sources of the capstone (Kaynaklar)

The capstone teaches no new behaviour: each of its steps is a step of an earlier lesson's mirror task, and every
statement about BimApp (Vendor), the CERTU objectives or IFC4 behind that step comes from the page that lesson lists in
its own sources.md (opened on 2026-12-28, quotes under 15 words). The capstone's files therefore carry no Vendor URL
of their own: open the lesson a step names.

Bitirme projesi yeni bir davranış öğretmez: her adımı daha önceki bir dersin ayna görevinin bir adımıdır; o adımın
arkasındaki her bilgi, o dersin kendi sources.md'sindeki sayfadan gelir.

## A. The lessons and their sources

| # | Lesson | Steps of the capstone | Its sources |
|---|---|---|---|
| L01 | 01-levels-types | 1–7, 18 (levels, grids, wall type, walls, floor, doors, window, room, IFC4 export) | ../01-levels-types/sources.md |
| L02 | 02-openings-ceilings-components | 4 (the rectangle), 8, 9 (ceiling, furniture) | ../02-openings-ceilings-components/sources.md |
| L03 | 03-roofs-attach | 10, 11 (footprint roof, gable edges, attach) | ../03-roofs-attach/sources.md |
| L09 | 09-views | 12, 13 (section, crop) | ../09-views/sources.md |
| L10 | 10-view-display | 13 (view scale) | ../10-view-display/sources.md |
| L11 | 11-text-tags | 14 (text note, tags, numbers in tags) | ../11-text-tags/sources.md |
| L12 | 12-dimensions-details | 15 (an aligned dimension) | ../12-dimensions-details/sources.md |
| L13 | 13-schedules | 6 (two door types), 16, 19 (door schedule, export) | ../13-schedules/sources.md |
| L14 | 14-sheets | 17, 20 (sheets, title block, view title, combined PDF) | ../14-sheets/sources.md |

## B. Exam objectives

| # | Source | Used for |
|---|---|---|
| B2 | https://example.invalid/removed-link (© 2022 CertBody; read with pdftotext on 2026-12-28 for bim/docs/objectives.json) | the objective ids in the front matter and the self-check list, as named in bim/docs/objectives.json; the capstone does not claim to cover every objective (it covers the three domains: modeling, display, documentation) |

## C. IFC4

The IFC part of the checker is ifccheck.js `checkLesson` with lessons 02's and 03's checks (ceilings, furniture, roof,
attached walls); its attribute positions come from the IFC4 ADD2 TC1 pages listed in ../01-levels-types/sources.md
part C and ../02-openings-ceilings-components/sources.md, ../03-roofs-attach/sources.md.

## D. UNVERIFIED (carried over; not taught as fact, not an error in the checker)

- Every UNVERIFIED item of the lessons named above stays so here, in particular: how a wall opening or a roof's form
  is written to IFC (lessons 02, 03: warnings), what a schedule's text export holds beyond the dialog's options (13),
  that a sheet list exports like other schedules and that a PDF export at 100 % keeps true scale (14).
- What a room tag shows by default (lesson 11 has the student type numbers; the capstone only asks for one tag).
- The capstone's fixtures (fixtures/) were made by the tool's own export of this house (bim/tests/lesson-capstone.test.mjs),
  not by BimApp: no BimApp export of this house has been checked yet.
