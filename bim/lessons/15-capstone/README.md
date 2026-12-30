# Ders 15 / Lesson 15: düzey 1 son görevi / level 1 final task

learn.compu.tr'nin BIM yolunda düzey 1'in son görevi: küçük bir evi bim.compu.tr'de baştan sona yapmak. Level 1's
final task on the BIM path: one small house, done end to end in bim.compu.tr.

Until level 3 this lesson was called the capstone. Its folder, ids, fixtures and checker keep the name `15-capstone`
(the ids are in question ids, fixtures and the checker); what the student reads now calls it the level 1 final task.
The capstone projects of level 3 are lesson 18 (bim/lessons/18-capstone-projects), which builds on this house.

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr → IFC4 + door schedule TXT + combined sheet PDF (checker), self-check list, about 3 hours |

There is no how-to, reference or explanation of its own: every step is a step of an earlier tutorial (lessons 01, 02,
03, 09–14, each step names it), so the other Diátaxis parts are those lessons'. There are no questions of its own
either.

Objectives practised (front matter of the tutorial): K09.a, K05.a, K05.b, K12.c, K01.a, K01.b, K03.a, K03.d, K12.a,
K02.a, K02.b, K07.a, K03.b, K04, K03.c, K01.c, K10.b, K10.g, K11.a, K13.a, K14.a, K14.c, K14.d, K15.a, K16.a, K16.b,
K18.a, K18.b: all three domains of the curriculum, not every objective.

- **check.mjs** (`node bim/lessons/15-capstone/check.mjs file.ifc|file.txt|file.pdf [tr|en]`): the lesson file check
  with the expectations `TASK_15` of bim/public/app/check/checks-p2b.js (`ifc` for ifccheck.js checkLesson,
  `schedule` for checks-p2a-b.js checkSchedule, `pdf` for checkSheetPdf).
- **fixtures/task-15-pass.ifc** and **fixtures/task-15-doors-pass.txt** are the tool's own export of the house
  (bim/tests/lesson-capstone.test.mjs builds it through the kernel with the calls of lessons 01–03, 11 and 13 and keeps
  the fixtures equal to the export; `WRITE_FIXTURES=1` refreshes them). **fixtures/task-15-sheets-pass.pdf** is two A3
  landscape pages written by the tool.
- The check page (`app/check/?lesson=15`) takes .ifc, .txt, .csv and .pdf and picks the check by the file.

## Words the lesson quotes from the tool

Bold words in the tutorial are the tool's own words (bim/public/app/strings.js), a tool and one of its modes
("Tool ▸ mode"), or "Family: Type" names, except these, which are not the tool's (names the lesson gives, units):

- TR: …, cm, A101, A102, Kat 0, Kat 1, Kesit 1, L15-EXT
- EN: …, cm, A101, A102, Level 0, Level 1, Section 1, L15-EXT
