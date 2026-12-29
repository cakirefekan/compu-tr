# Ders 14 / Lesson 14: paftalar / sheets

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 50 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Sorular / Questions | questions.json (22: 11 for K18.a, 5 for K18.b, 6 marked with a topic of the P2b row and not counted; 3 scenarios) | | without the software |

Objectives: K18.a (place a view on a sheet and adjust it: i. its size, ii. its title and extension line, iii. activate
and deactivate it), K18.b (enter information on a title block). Prerequisites: lesson 09 (views, crop), lesson 13
(schedules).

- **check.mjs** (`node bim/lessons/14-sheets/check.mjs file.txt|file.pdf [tr|en]`), **fixtures/task-14-sheets-pass.txt**
  (hand-written), **fixtures/task-14-sheets-pass.pdf** (two A3 pages written by the tool): the lesson file check for
  the sheet list and the PDF of the tutorial's step 10, with the expectations `TASK_14` of
  bim/public/app/check/checks-p2b.js. bim/tests/lesson-p2b-checks.test.mjs derives failing variants from them;
  bim/tests/lesson-p2b-tool.test.mjs checks the tool's own export of the tutorial's end state.

## Words the lesson quotes from the tool (bim/tests/lesson-p2a-words.test.mjs)

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), a tool and one of its
modes ("Tool ▸ mode"), or "Family: Type" names, except these, which are not the tool's (values typed, names the lesson
gives):

- TR: …, A101, A102, 1:50, 1:100
- EN: …, A101, A102, 1:50, 1:100
