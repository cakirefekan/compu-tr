# Ders 02 / Lesson 02: boşluklar, şaft, asma tavan, donatılar / openings, a shaft, a ceiling, components

learn.compu.tr'nin BIM yolunun ikinci dersi (Diátaxis). The second lesson of the BIM path on learn.compu.tr (Diátaxis).
Objectives (bim/docs/objectives.json): 1.2.c, 1.3.b, 1.4, and the sketch tools of 1.3.d (rectangle, polygon).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 50 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 15 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 15 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 15 min |
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → IFC4, 60 min |
| Sorular / Questions | questions.json (each tied to an objective id; `kind: scenario` for situation questions) | | without the software |

- **sources.md**: every Vendor and buildingSMART page the lesson relies on, with a short quote; the tool behaviour
  the lesson relies on (T); and what is UNVERIFIED and not taught.
- **expect.json**: what the mirror task's checker asks for. **check.mjs**:
  `node bim/lessons/02-openings-ceilings-components/check.mjs file.ifc [tr|en]` runs the tool's checker
  (bim/public/app/check/ifccheck.js, `checkLesson`) with it.
- **fixtures/mirror-02-pass.ifc**: a hand-written IFC4 file that passes; bim/tests/lesson-a-ifccheck.test.mjs derives
  failing variants from it and also checks the tool's own export of the tutorial model.

Builds on lesson 01 (levels, types, walls, floors) but does not need its file: the tutorial starts from a new project.

## Words the lessons quote from the tool (bim/tests/lesson-a-contract.test.mjs)

The tutorial and the how-to write the tool's own words in **bold**. Bold words that are not the tool's words:

- TR: cm, 22,80 m², 43,83 m², Automatically:, Kendiliğinden:, Çizerek:
- EN: cm, 22.80 m², 43.83 m², Automatically:, By sketch:

## Coverage

This lesson teaches 1.2.c (wall openings and shafts), 1.3.b (automatic and sketched ceilings), 1.4 (components) and,
of 1.3.d, the rectangle and polygon sketches, arcs and the keys (step 8, a practice in a new project; mirror step 8,
not checked). Lesson 03 teaches the rest of 1.3.d (picking walls, extending into the wall core, editing a sketch
after placing). The coverage table of every lesson is bim/lessons/README.md.
