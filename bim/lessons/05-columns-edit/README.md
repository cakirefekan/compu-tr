# Ders 05 / Lesson 05: kolonlar, kopyala, döndür, taşı / columns, copy, rotate, move

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 45 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → IFC4, 45 min |
| Sorular / Questions | questions.json (20, each tied to an objective id; 2 scenarios) | | without the software |

Objectives: 2.4.a (load families), 2.4.b (system, loadable, in-place), 1.5.c (architectural columns on a grid),
1.8.a (move, copy, rotate). Prerequisite: lesson 01 (levels, grids, types).

- **sources.md**: every Vendor and buildingSMART page this lesson relies on, opened on 2026-12-28, with a short quote;
  and what is UNVERIFIED.
- **expect.json**: what the mirror task asks for (the same values as `MIRROR_05` in
  bim/public/app/check/checks-b.js; bim/tests/lesson-b-checks.test.mjs keeps them equal).
- **check.mjs**: `node bim/lessons/05-columns-edit/check.mjs file.ifc [tr|en]` checks a mirror-task export.
- **fixtures/mirror-05-pass.ifc**: a hand-written IFC4 file that passes; the test derives failing variants from it.

## Words the lessons quote from the tool (bim/tests/lesson-b-contract.test.mjs)

Bold words in the tutorial and how-to are the tool's own words (strings.js) or "Family: Type" names, except:

- TR: cm, 1, 2, 3, 4, 6, A, B, L05-COL, yüklenebilir, …, +
- EN: cm, 1, 2, 3, 4, 6, A, B, L05-COL, loadable, …, +

## Tool gaps this lesson met: closed after the P1 reviews

- Rotate now takes a typed angle: after the centre, digits and Enter turn the selection counter-clockwise by that
  many degrees (BimApp: "Specify the angle of rotation, and press Enter.", Rotate Elements, sources.md A63; the
  direction of BimApp typed angle is not on the page, the tool's counter-clockwise is its own rule). The tutorial
  still clicks a direction; the how-to gives both ways.
- Columns follow their grids: the column parameter **Moves with grids** (on by default, the tool's choice) keeps a
  column on the crossing of the grids it stands on, or at the same place along one grid, when those grids move or
  their ends are dragged (BimApp: "Columns move when grid lines are moved.", sources.md A42). The mirror task tries it
  in step 7.
