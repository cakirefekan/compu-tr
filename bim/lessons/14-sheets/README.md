# Ders 14 / Lesson 14: paftalar / sheets

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 50 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → sheet list TXT (checker) + sheets PDF (checker: pages; self-check list), 50 min |
| Sorular / Questions | questions.json (22: 11 for 3.6.a, 5 for 3.6.b, 6 marked with a topic of the P2b row and not counted; 3 scenarios) | | without the software |

Objectives: 3.6.a (place a view on a sheet and adjust it: i. its size, ii. its title and extension line, iii. activate
and deactivate it), 3.6.b (enter information on a title block). Prerequisites: lesson 09 (views, crop), lesson 13
(schedules).

- **sources.md**: rows A301–A339, A218; B301; UNVERIFIED (D). Every page opened and every quote found on it on
  2026-12-29.
- **expect.json** (`MIRROR_14` of bim/public/app/check/checks-p2b.js), **check.mjs** (`node check.mjs file.txt|file.pdf
  [tr|en]`), **fixtures/mirror-14-sheets-pass.txt** (hand-written as the mirror task's export would look),
  **fixtures/mirror-14-sheets-pass.pdf** (two A3 pages written by the tool; no PDF exported by BimApp has been checked
  yet). bim/tests/lesson-p2b-checks.test.mjs derives failing variants from them; bim/tests/lesson-p2b-tool.test.mjs
  checks the tool's own export of the tutorial's end state.

## Words the lesson quotes from the tool (bim/tests/lesson-p2a-words.test.mjs)

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), a tool and one of its
modes ("Tool ▸ mode"), or "Family: Type" names, except these, which are not the tool's (values typed, names the lesson
gives):

- TR: …, A101, A102, 1:50, 1:100
- EN: …, A101, A102, 1:50, 1:100
