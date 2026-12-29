# Ders 13 / Lesson 13: listeler / schedules

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 40 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Sorular / Questions | questions.json (16, each tied to an objective id; 2 scenarios) | | without the software |

Objectives: K16.a (door and window schedules), K16.b (fields, filters, sorting/grouping, itemize or not), K16.c (enter
and change data in a schedule). Prerequisite: lesson 01 (doors, windows, types); lesson 11 exported a first schedule.

- **check.mjs** (`node bim/lessons/13-schedules/check.mjs file.txt [tr|en]`), **fixtures/task-13-doors-pass.txt**,
  **fixtures/task-13-windows-pass.txt**: the lesson file check for the two text files of the tutorial's step 8, with
  the expectations `TASK_13` of bim/public/app/check/checks-p2a-b.js. The fixtures are hand-written;
  bim/tests/lesson-p2a-b-checks.test.mjs derives failing variants from them, and bim/tests/lesson-p2a-b-tool.test.mjs
  checks that the tool's own export passes.

## Words the lesson quotes from the tool (bim/tests/lesson-p2a-words.test.mjs)

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), a tool and one of its
modes ("Tool ▸ mode"), or "Family: Type" names, except these, which are not the tool's (values typed, names the lesson
gives):

- TR: …, L13-D80, L13-D90, L13-W120, L13-W60
- EN: …, L13-D80, L13-D90, L13-W120, L13-W60

## The tool and this lesson

- Schedules are on the interface (Schedules and New schedule… in the Project panel, a panel over the views with Properties…,
  Show in model, Export TXT and Export CSV). bim/tests/lesson-p2a-b-tool.test.mjs builds this tutorial's model, exports
  the tool's own two schedules as text and runs them through this lesson's checker (`checkScheduleLesson`), in TR and
  EN; bim/tests/bench/schedules.mjs checks the panel in a browser.
- Where the lesson follows the tool: Properties… opens above the table and every change shows at once (no OK); a
  schedule's settings are Fields, Filter (all must hold), Sort / group, Itemize every instance and Grand totals.
