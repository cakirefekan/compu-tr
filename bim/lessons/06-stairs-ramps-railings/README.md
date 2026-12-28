# Ders 06 / Lesson 06: merdiven, rampa, korkuluk / stairs, ramps, railings

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 50 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → IFC4, 50 min |
| Sorular / Questions | questions.json (20, each tied to an objective id; 3 scenarios) | | without the software |

Objectives: 1.6.a (straight stairs of runs and landings), 1.6.b (ramps by sketching a run), 1.6.c (railings: by
sketch, on a stair or ramp, editing the path). Prerequisite: lesson 01.

- **sources.md**, **expect.json** (`MIRROR_06`), **check.mjs**, **fixtures/mirror-06-pass.ifc**: as in lesson 05.

## Words the lessons quote from the tool (bim/tests/lesson-b-contract.test.mjs)

- TR: cm, …, +, ×, L06-RAIL
- EN: cm, …, +, ×, L06-RAIL

## Tool gaps this lesson met

- A stair gets no railings by itself. BimApp creates them with the run by default (sources.md A43). Not needed for the
  objectives (railings are placed **On a stair**), so the lesson teaches placing them; a later step could offer a
  "railings on both sides" choice when a stair is placed.
- A ramp can be sketched as a run or by its boundary (start edge, then the far edge: a straight rectangle only; step
  4.5 of the tutorial). BimApp Boundary and Riser tools allow other shapes and landings; the tool has no ramp
  landings (p1-spec.md §12).
- The **On a stair** mode places one side per click; there is no "both sides" click.
