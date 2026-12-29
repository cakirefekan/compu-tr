# Ders 15 / Lesson 15: bitirme projesi / capstone

learn.compu.tr'nin BIM yolunun son ödevi: küçük bir evi gerçek BimApp baştan sona yapmak. The BIM path's last
assignment: one small house, done end to end in real BimApp.

| | TR | EN | |
|---|---|---|---|
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → IFC4 + door schedule TXT + combined sheet PDF (checker), self-check list, about 3 hours |

There is no tutorial, how-to, reference or explanation of its own: every step is a step of an earlier mirror task
(lessons 01, 02, 03, 09–14; sources.md part A says which), so the Diátaxis parts are those lessons'. Without BimApp the
same house is rehearsed in bim.compu.tr with those lessons' tutorials. There are no questions of its own either: the
practice exam (bim/lessons/exam/) draws from every lesson's questions.

Objectives practised (front matter of the mirror task): 2.1.a, 1.5.a, 1.5.b, 2.4.c, 1.1.a, 1.1.b, 1.3.a, 1.3.d, 2.4.a,
1.2.a, 1.2.b, 1.7.a, 1.3.b, 1.4, 1.3.c, 1.1.c, 2.2.b, 2.2.g, 2.3.a, 3.1.a, 3.2.a, 3.2.c, 3.2.d, 3.3.a, 3.4.a, 3.4.b,
3.6.a, 3.6.b: all three domains of the objectives, not every objective.

- **expect.json** (`MIRROR_15` of bim/public/app/check/checks-p2b.js: `ifc` for ifccheck.js checkLesson, `schedule` for
  checks-p2a-b.js checkSchedule, `pdf` for checkSheetPdf), **check.mjs** (`node check.mjs file.ifc|file.txt|file.pdf
  [tr|en]`).
- **fixtures/mirror-15-pass.ifc** and **fixtures/mirror-15-doors-pass.txt** are the tool's own export of the house
  (bim/tests/lesson-capstone.test.mjs builds it through the kernel with the calls of lessons 01–03, 11 and 13 and keeps
  the fixtures equal to the export; `WRITE_FIXTURES=1` refreshes them). **fixtures/mirror-15-sheets-pass.pdf** is
  hand-made (two A3 landscape pages): the tool's sheets are not on p2b yet.
- The check page (`app/check/?lesson=15`) takes .ifc, .txt, .csv and .pdf and picks the check by the file.
