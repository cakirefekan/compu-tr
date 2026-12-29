# Ders 13 / Lesson 13: listeler / schedules

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 40 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → 2 schedule TXT (checker), 45 min |
| Sorular / Questions | questions.json (16, each tied to an objective id; 2 scenarios) | | without the software |

Objectives: 3.4.a (door and window schedules), 3.4.b (fields, filters, sorting/grouping, itemize or not), 3.4.c (enter
and change data in a schedule). Prerequisite: lesson 01 (doors, windows, types); lesson 11 exported a first schedule.

- **sources.md**: rows A2, A215, A218–A220, A252–A257, A270; B2; UNVERIFIED (D).
- **expect.json** (`MIRROR_13` of bim/public/app/check/checks-p2a-b.js), **check.mjs** (`node check.mjs file.txt
  [tr|en]`), **fixtures/mirror-13-doors-pass.txt**, **fixtures/mirror-13-windows-pass.txt** (hand-written: no schedule
  exported by BimApp has been checked yet; bim/tests/lesson-p2a-b-checks.test.mjs derives failing variants from them).

## Words the lesson quotes from the tool (bim/tests/lesson-p2a-words.test.mjs)

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), a tool and one of its
modes ("Tool ▸ mode"), or "Family: Type" names, except these, which are not the tool's (values typed, names the lesson
gives):

- TR: …, L13-D80, L13-D90, L13-W120, L13-W60
- EN: …, L13-D80, L13-D90, L13-W120, L13-W60

## The tool and this lesson

- Schedules are on the interface (Schedules and New schedule… in the tree, a panel over the views with Properties…,
  Show in model, Export TXT and Export CSV). bim/tests/lesson-p2a-b-tool.test.mjs builds this tutorial's model, exports
  the tool's own two schedules as text and runs them through this lesson's checker (`checkScheduleLesson`), in TR and
  EN; bim/tests/bench/schedules.mjs checks the panel in a browser.
- Where the lesson follows the tool: Properties… opens above the table and every change shows at once (no OK); a
  schedule's settings are Fields, Filter (all must hold), Sort / group, Itemize every instance and Grand totals.
