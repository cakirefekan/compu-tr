# Ders 07 / Lesson 07: mahal ayırma çizgileri ve malzemeler / room separation lines and materials

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 40 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → IFC4, 45 min |
| Sorular / Questions | questions.json (14, each tied to an objective id; 2 scenarios) | | without the software |

Objectives: 1.7.d (room separation lines), 2.4.d (another material for an element or a part of it); 2.4.b again in
the explanation. Prerequisite: lesson 01 (walls, layers, rooms).

- **sources.md**, **expect.json** (`MIRROR_07`), **check.mjs**, **fixtures/mirror-07-pass.ifc**: as in lesson 05.

## Words the lessons quote from the tool (bim/tests/lesson-b-contract.test.mjs)

- TR: cm, …, L07-WALL, L07-DOOR, Salon, Mutfak, 33,96 m², 22,42 m²
- EN: cm, …, L07-WALL, L07-DOOR, Living, Kitchen, 33.96 m², 22.42 m²

## Tool gaps this lesson met: closed after the P1 reviews

- Materials in the project tree can be duplicated (⧉, a new unique name, the same colour), renamed (✎) and given
  another colour. The tutorial still uses the built-in Gypsum board and Timber; a student may duplicate them as
  `L07-GYPSUM` and `L07-WOOD`, as in the mirror task (sources.md A56: duplicating a similar material).
- A loadable family's material parameter can be made an instance parameter in the type editor's family tab (its
  scope column), as a family's author chooses "Instance or Type" in BimApp (sources.md A55). Each element then has its
  own material; the geometry uses it and the IFC writes it on the element.
- Two rooms in one enclosed region (after a separation line is deleted, say) now each carry a warning. BimApp gives
  the area to one room and shows the others as "Redundant Room" (sources.md A61, verified on 2026-12-29); since O-T
  the tool does the same (the first placed keeps the area, the other shows "Redundant room").
