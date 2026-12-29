# Ders 12 / Lesson 12: ölçüler ve ayrıntılar / dimensions and details

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 50 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Sorular / Questions | questions.json (25, each tied to an objective id; 2 scenarios) | | without the software |

Objectives: K15.a–K15.d (the five kinds of dimension, lock and equality, dimension types, witness lines), K17
(detail lines, detail components, filled and masking regions, insulation). Prerequisite: lessons 01 and 11.

- **check.mjs** (`node bim/lessons/12-dimensions-details/check.mjs file.ifc [tr|en]`), **fixtures/task-12-pass.ifc**:
  the lesson file check for the IFC4 file of the tutorial's step 10, with the expectations `TASK_12` of
  bim/public/app/check/checks-p2a-b.js: six walls of `L12-WALL` at 0, 350, 700, 1050, 1400 and 1500 cm. The fixture
  is hand-written; bim/tests/lesson-p2a-b-checks.test.mjs also builds the tutorial's final walls with the P1 kernel,
  exports them with the tool's IFC writer and runs the same check.
- What the checker can see is the result of the dimensions (where the walls ended up, by relative positions); the
  dimensions, types, witness lines and the drafting view are only on the PDFs, which are not checked.
- IFC: the tool writes no dimensions or detail items to IFC (ifc-map §8).

## Words the lesson quotes from the tool (bim/tests/lesson-p2a-words.test.mjs)

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), a tool and one of its
modes ("Tool ▸ mode"), or "Family: Type" names, except these, which are not the tool's (values typed, names the lesson
gives):

- TR: …, 100, 1200, 300, 300, 300, 500, EQ, L12-WALL, Doğrusal., Açı., Yarıçap ve çap.
- EN: …, 100, 1200, 300, 300, 300, 500, EQ, L12-WALL, Linear., Angular., Radial and diameter.

## The tool and this lesson

- Dimensions (five kinds), locks, EQ, witness lines, dimension types, detail lines, filled and masking regions, detail
  components, insulation and drafting views are on the interface. bim/tests/bench/lessons-p2a-tutorials.mjs follows the
  tutorial's dimension steps and checks the walls' positions the lesson's checker reads.
- The tool's rules this lesson relies on: a segment's value, the element it moves and its lock are in the dimension's
  properties, and EQ is a box there; a witness line is moved by two clicks, Tab choosing the reference; a linear
  dimension measures along the horizontal or the vertical its references are across (our rule).
- When equality is turned on, the tool spaces the inner references between the first and the last (spec §5.3); the
  checker reads only relative positions.
