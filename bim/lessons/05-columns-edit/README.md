# Ders 05 / Lesson 05: kolonlar, kopyala, döndür, taşı / columns, copy, rotate, move

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 45 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Sorular / Questions | questions.json (20, each tied to an objective id; 2 scenarios) | | without the software |

Objectives: K12.a (load families), K12.b (system, loadable, in-place), K05.c (architectural columns on a grid),
K08.a (move, copy, rotate). Prerequisite: lesson 01 (levels, grids, types).

- **check.mjs**: `node bim/lessons/05-columns-edit/check.mjs file.ifc [tr|en]` checks the IFC4 file downloaded at the
  end of the tutorial (step 8) with the tool's checker (bim/public/app/check/checks-b.js, `TASK_05`), the same as the
  lesson file check page (`app/check/?lesson=05`); bim/tests/lesson-b-checks.test.mjs keeps the page's expectations
  (bim/public/app/check/lessons.js) equal to `TASK_05` and checks the tool's own export of the tutorial model.
- **fixtures/task-05-pass.ifc**: a hand-written IFC4 file that passes; the test derives failing variants from it.

## Words the lessons quote from the tool (bim/tests/lesson-b-contract.test.mjs)

Bold words in the tutorial and how-to are the tool's own words (strings.js) or "Family: Type" names, except:

- TR: cm, 1, 2, 3, 4, 6, A, B, L05-COL, yüklenebilir, …, +
- EN: cm, 1, 2, 3, 4, 6, A, B, L05-COL, loadable, …, +

## Tool gaps this lesson met: closed after the P1 reviews

- Rotate now takes a typed angle: after the centre, digits and Enter turn the selection counter-clockwise by that
  many degrees (the tool's rule). The tutorial still clicks a direction; the how-to gives both ways.
- Columns follow their grids: the column parameter **Moves with grids** (on by default, the tool's choice) keeps a
  column on the crossing of the grids it stands on, or at the same place along one grid, when those grids move or
  their ends are dragged.
