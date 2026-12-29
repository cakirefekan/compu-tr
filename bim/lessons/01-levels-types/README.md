# Ders 01 / Lesson 01: kotlar, akslar ve tipler / levels, grids and types

learn.compu.tr'nin BIM yolunun ilk dersi (Diátaxis). The first lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 60 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 15 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 20 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 15 min |
| Sorular / Questions | questions.json (64, each tied to an objective id) | | without the software |

- **check.mjs**: `node bim/lessons/01-levels-types/check.mjs file.ifc [tr|en]` checks the IFC4 file the student
  downloads at the end of the tutorial (step 12) with the tool's checker (bim/public/app/check/ifccheck.js, `TASK_01`). The same checker runs in the browser at
  bim/public/app/check/index.html; the file never leaves the student's machine.
- **fixtures/task-01-pass.ifc**: a hand-written IFC4 file that passes; bim/tests/lesson-ifccheck.test.mjs derives the
  failing variants from it.

Front matter of every lesson file: `lesson`, `kind`, `lang`, `title`, `objectives` (ids from bim/docs/objectives.json,
branch p1), `minutes`, `tool`.

## Words the lessons quote from the tool (bim/tests/lesson-contract.test.mjs)

The tutorial and the how-to write the tool's own words in **bold**: buttons, tabs, fields, modes, parameter labels,
messages, family and type names (as the tool shows them, "Family: Type" in the type selector). The contract test
reads every bold word of 1-tutorial / 1-ogretici and 2-how-to / 2-nasil-yapilir and fails unless it is a text of bim/public/app/strings.js in that language, or is on the list below. When the
interface changes a word, the test says which lesson word no longer exists.

Bold words that are not the tool's words (names the student types, values, emphasis):

- TR: bir tipi, bir örneği, cm, kapatın, Parapet, 1, 2, 3, B, …, saat yönünde, 44,02 m², 43,62 m², 1,44 m², 5 cm'den
  8 cm'ye, bütün, L01-EXT, örnek, tahmin etmez, Boşluk Alanı, kategori › aile › tip › örnek, Hepsi:, Yalnız biri:,
  Birkaçı, başka bir değerle:, 120 × 120
- EN: a type, an instance, cm, clear, Parapet, 1, 2, 3, B, …, clockwise, 44.02 m², 43.62 m², 1.44 m², from 5 cm to 8
  cm, every, L01-EXT, instance, guesses, Opening Area, category › family › type › instance, All:, Only one:, A few, to
  another value:, 120 × 120

Behaviour the tutorial relies on (bim/docs/p1-spec.md, checked by the kernel tests): new projects have two levels at
0 and 300 cm; grid names continue the last one (1 → 2, A → B); non-membrane layers ≥ 0.4 cm and a non-empty core; a
wall's exterior is on the left of its drawing direction (walls drawn clockwise face out); room area from the walls'
finish faces; type formulas on loadable families; a bare number in a formula is an error; IFC4 export with
IfcWallType, layer sets, voids/fills, Pset_WallCommon and Qto_SpaceBaseQuantities.

## What this lesson covers, and what it does not

Lesson 01 teaches K01.a, K01.b, K02.a, K02.b, K03.a, K03.d (pick walls and chain only), K05.a, K05.b, K07.a, K07.b,
K07.c, K09.a, K09.b and K12.c, and has questions on K12.a and K12.b (lesson 05 teaches both in the tool). Its
questions cover every objective of the tutorial with at least four. The other in-P1 objectives are taught by lessons
02, 03, 05, 06 and 07; the whole table is bim/lessons/README.md. Outside P1 altogether: K08.b–h, K10, K11 and
K13–K18 (lessons 08–14).
