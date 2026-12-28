# Ders 08 / Lesson 08: düzenleme araçları / modify tools

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 60 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → IFC4, checked by the checker, 60 min |
| Sorular / Questions | questions.json (31, each tied to an objective id; 2 scenarios) | | without the software |

Objectives: 1.8.b (trim/extend), 1.8.c (align, offset), 1.8.d (mirror), 1.8.e (split, with or without a gap), 1.8.f
(linear and radial arrays), 1.8.g (scale), 1.8.h (pin/unpin, copy and paste aligned). Prerequisites: lessons 01 and 05.

- **sources.md**: every Vendor and buildingSMART page this lesson relies on, opened on 2026-12-28, with a short quote;
  and what is UNVERIFIED.
- **expect.json**: what the mirror task asks for (the same values as `MIRROR_08` in
  bim/public/app/check/checks-p2a-a.js; bim/tests/lesson-p2a-a-checks.test.mjs keeps them equal).
- **check.mjs**: `node bim/lessons/08-modify-tools/check.mjs file.ifc [tr|en]` checks a mirror-task export.
- **fixtures/mirror-08-pass.ifc**: a hand-written IFC4 file that passes; the test derives failing variants from it,
  and a variant without wall axes (the checker then reads the walls' bodies).

Pin (step 9) and the align lock (step 3) are not checked: an IFC file does not carry them (ifc-map.md §8).

## Words the lesson quotes from the tool (bim/tests/lesson-p2a-words.test.mjs)

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), a tool and one of its
modes ("Tool ▸ mode"), or "Family: Type" names, except these, which are not the tool's (values typed, names the lesson
gives):

- TR: cm, …, L08-WALL
- EN: cm, …, L08-WALL

## The tool and this lesson

- The modify group is on the interface (tools Trim/Extend, Align, Offset, Mirror, Split, Split with gap, Array, Scale,
  Pin / Unpin, Copy to clipboard, Paste aligned, with their modes and options in the tool strip). The browser check
  bim/tests/bench/lessons-p2a-tutorials.mjs follows this tutorial's steps through the interface and exports its IFC,
  which passes this lesson's checker; bim/tests/lesson-p2a-a-kernel.test.mjs builds the same model with the kernel.
- Where the lesson follows the tool rather than a BimApp page: BimApp can also trim several elements picked by a box;
  this tool takes them one click at a time (the kernel has the box, the interface does not). A radial array takes its
  centre by a click and its angle typed, then Enter; with **to the last**, a whole turn is shared by all the members
  (our rule), and an angle that puts a copy on the original is refused. A trimmed or extended wall's doors keep their
  place in the plan (our rule). Align's **Lock** is kept by the constraint solver of lesson 12.
