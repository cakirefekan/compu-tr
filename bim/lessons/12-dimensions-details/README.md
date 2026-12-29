# Ders 12 / Lesson 12: ölçüler ve ayrıntılar / dimensions and details

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 50 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → IFC4 (checker) + PDF (self-check), 60 min |
| Sorular / Questions | questions.json (25, each tied to an objective id; 2 scenarios) | | without the software |

Objectives: 3.3.a–3.3.d (the five kinds of dimension, lock and equality, dimension types, witness lines), 3.5
(detail lines, detail components, filled and masking regions, insulation). Prerequisite: lessons 01 and 11.

- **sources.md**: rows A2, A33, A72, A217, A221–A251, A290–A293; B2; IFC4 pages C201–C206; UNVERIFIED (D).
- **expect.json** (`MIRROR_12` of bim/public/app/check/checks-p2a-b.js), **check.mjs** (`node check.mjs file.ifc
  [tr|en]`), **fixtures/mirror-12-pass.ifc**: six walls of `L12-WALL` at 0, 350, 700, 1050, 1400 and 1500 cm
  (hand-written; no IFC file exported by BimApp has been checked yet). bim/tests/lesson-p2a-b-checks.test.mjs also
  builds the tutorial's final walls with the P1 kernel, exports them with the tool's IFC writer and runs the same check.
- What the checker can see is the result of the dimensions (where the walls ended up); the dimensions, types, witness
  lines and the drafting view are on the PDF, checked by the self-check list.
- IFC: the tool writes no dimensions or detail items to IFC (ifc-map §8). BimApp writes notes and filled regions only
  with its *Export 2D plan view elements* option (A293); the page does not name dimensions.

## Words the lesson quotes from the tool (bim/tests/lesson-p2a-words.test.mjs)

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), a tool and one of its
modes ("Tool ▸ mode"), or "Family: Type" names, except these, which are not the tool's (values typed, names the lesson
gives):

- TR: …, 100, 1200, 300, 300, 300, 500, EQ, L12-WALL, Doğrusal., Açı., Yarıçap ve çap.
- EN: …, 100, 1200, 300, 300, 300, 500, EQ, L12-WALL, Linear., Angular., Radial and diameter.

## The tool and this lesson

- Dimensions (five kinds), locks, EQ, witness lines, dimension types, detail lines, filled and masking regions, detail
  components, insulation and drafting views are on the interface. bim/tests/bench/lessons-p2a-tutorials.mjs follows the
  tutorial's dimension steps and checks the walls' positions the mirror task's checker reads.
- Where the lesson follows the tool: a segment's value, the element it moves and its lock are in the dimension's
  properties, and EQ is a box there (BimApp clicks the value, the lock and the EQ symbol in the drawing); a witness line
  is moved by two clicks (BimApp drags it), Tab choosing the reference; a linear dimension measures along the
  horizontal or the vertical its references are across (our rule).
- When equality is turned on, the tool spaces the inner references between the first and the last (spec §5.3). The
  Vendor page opened says the references "remain at equal distances" and that moving one moves all together
  (sources.md A230); which ones move when EQ is first clicked is UNVERIFIED, so the mirror task locks the overall
  dimension first, and its checker reads only relative positions.
