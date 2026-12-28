# Ders 03 / Lesson 03: çatı ve bağlanan duvarlar / roofs, and walls attached to them

learn.compu.tr'nin BIM yolunun üçüncü dersi (Diátaxis). The third lesson of the BIM path on learn.compu.tr (Diátaxis).
Objectives (bim/docs/objectives.json): 1.3.c, 1.1.c, and of 1.3.d picking walls (with the chain), extending into the
wall core and editing a sketch after placing.

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 50 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 15 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 15 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 15 min |
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → IFC4, 50 min |
| Sorular / Questions | questions.json (each tied to an objective id; `kind: scenario` for situation questions) | | without the software |

- **sources.md**: the Vendor and buildingSMART pages, with short quotes; the tool behaviour relied on (T); what is
  UNVERIFIED.
- **expect.json** and **check.mjs**: `node bim/lessons/03-roofs-attach/check.mjs file.ifc [tr|en]` runs the tool's
  checker (`checkLesson`) with the lesson's expectations.
- **fixtures/mirror-03-pass.ifc**: a hand-written IFC4 file that passes (millimetres, degrees, two gable walls as
  boundary representations); bim/tests/lesson-a-ifccheck.test.mjs derives failing variants and checks the tool's own
  export of the tutorial model.

## Words the lessons quote from the tool (bim/tests/lesson-a-contract.test.mjs)

Bold words in the tutorial and the how-to that are not the tool's words:

- TR: cm, 23,94 m², Beşik:, Tek eğimli:, Kırma:, Düz:
- EN: cm, 23.94 m², Gable:, Shed:, Hip:, Flat:

## Coverage

This lesson teaches 1.3.c (footprint roofs, slope-defining edges, overhang), 1.1.c (attach top and base, detach) and
the remaining sketch skills of 1.3.d (arcs and the keys are in lesson 02, step 8). Several walls can be attached at
once, and the attachment lists name each host as "Category: Family: Type (Level)". Table: bim/lessons/README.md.
