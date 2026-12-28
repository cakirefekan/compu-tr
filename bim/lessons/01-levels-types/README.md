# Ders 01 / Lesson 01: kotlar, akslar ve tipler / levels, grids and types

learn.compu.tr'nin BIM yolunun ilk dersi (Diátaxis). The first lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 60 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 15 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 20 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 15 min |
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → IFC4, 75 min |
| Sorular / Questions | questions.json (34, each tied to an objective id) | | without the software |

- **sources.md**: every Vendor help page and buildingSMART page the lesson relies on, opened on 2026-12-28, with a
  short quote; and the list of what is UNVERIFIED and not taught.
- **check.mjs**: `node bim/lessons/01-levels-types/check.mjs file.ifc [tr|en]` checks a mirror-task export with the
  tool's checker (bim/public/app/check/ifccheck.js, `MIRROR_01`). The same checker runs in the browser at
  bim/public/app/check/index.html; the file never leaves the student's machine.
- **fixtures/mirror-01-pass.ifc**: a hand-written IFC4 file that passes; bim/tests/lesson-ifccheck.test.mjs derives the
  failing variants from it.

Front matter of every lesson file: `lesson`, `kind`, `lang`, `title`, `objectives` (ids from bim/docs/objectives.json,
branch p1), `minutes`, `tool`.

## Words the lessons quote from the tool (bim/tests/lesson-contract.test.mjs)

The tutorial and the how-to write the tool's own words in **bold**: buttons, tabs, fields, modes, parameter labels,
messages, family and type names (as the tool shows them, "Family: Type" in the type selector). The contract test
reads every bold word of 1-tutorial / 1-ogretici and 2-how-to / 2-nasil-yapilir (not the "In BimApp this is called…"
boxes) and fails unless it is a text of bim/public/app/strings.js in that language, or is on the list below. When the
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

Lesson 01 teaches 1.1.a, 1.1.b, 1.2.a, 1.2.b, 1.3.a, 1.3.d (pick walls and chain only), 1.5.a, 1.5.b, 1.7.a, 1.7.b,
1.7.c, 2.1.a, 2.1.b and 2.4.a–c (2.4.a only in the mirror task, 2.4.b only in questions). The tool already does more than the course
teaches: these in-P1 objectives have no lesson, mirror task or question yet: 1.1.c (attach top/base), 1.2.c (wall
openings and shafts; one question, L01-17), 1.3.b (ceilings), 1.3.c (footprint roofs, slope-defining edges,
overhang), 1.4 (components), 1.5.c (columns on a grid), 1.6.a–c (stairs, ramps, railings), 1.7.d (room separation
lines), 1.8.a (move, copy, rotate), 2.4.d (another material for an element or a part). Arcs and the modifier keys of 1.3.d are neither in the tool nor in a mirror task.
Outside P1 altogether: 1.8.b–h, 2.2–2.3 and all of Documentation (3.x). One lesson is far from readiness
for the exam; the coming lessons are planned in the plan file (P1–P4).

## Brand

The lessons name BimApp descriptively, in "In BimApp this is called…" boxes and in the mirror task, with links to
Vendor own help. The tool (bim/public, including app/check/) never does; the lesson test checks app/check/.
