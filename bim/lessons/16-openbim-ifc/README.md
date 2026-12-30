# Ders 16 / Lesson 16: openBIM ve IFC / openBIM and IFC

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis), düzey 1. A lesson of the BIM path on learn.compu.tr (Diátaxis),
level 1.

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 45 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Sorular / Questions | questions.json (15: 5 each for K19.a, K19.b, K19.c; 2 scenarios) | | without the software |

Objectives: K19.a (open an IFC file read-only and read its schema, spatial structure and counts), K19.b (find an
element and read its GlobalId, attributes, type, material, property sets and quantities), K19.c (follow an element
from one export to the next by its GlobalId; compare your own IFC with one from another source). Prerequisites:
lessons 01 and 02 (walls, doors, windows, rooms), lesson 15 (the IFC export).

The tutorial ends with a self-check list: the inspector itself shows what the lesson asks for, and there is no file
to check. Step 6 has the student download a buildingSMART sample (CC BY 4.0) from its repository; the repository's
copy for the tests is bim/tests/fixtures/openbim (README there). The tool's IFC inspector: bim/public/app/ifcview/
(read.js, geom.js) and ui/ifcview.js; its tests bim/tests/ifcview.test.mjs and bench/ifcview.mjs.

Statements about IFC are our own words from buildingSMART's and ISO's primary pages (opened 2026-12-30; the list of
sources is kept outside the repository); the short quotes in the explanation carry the credit line.

## Words the lesson quotes from the tool (bim/tests/lesson-p2a-words.test.mjs)

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), a tool and one of its
modes ("Tool ▸ mode"), or "Family: Type" names, except these, which are not the tool's (values typed, names the lesson
gives):

- TR: Kat 0
- EN: Level 0
