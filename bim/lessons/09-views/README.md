# Ders 09 / Lesson 09: görünümler / views

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 60 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → PDF, self-checked, 60 min |
| Sorular / Questions | questions.json (34, each tied to an objective id; 2 scenarios) | | without the software |

Objectives: 2.2.a (floor and ceiling plans), 2.2.b (sections, elevations), 2.2.c (detail and reference callouts),
2.2.d (drafting views), 2.2.e (3D views, section box), 2.2.f (cameras), 2.2.g (crop), 2.2.h (the three duplicates).
Prerequisite: lesson 01 (its saved project and its mirror-task model are used again).

- **sources.md**: every Vendor page this lesson relies on, opened on 2026-12-28, with a short quote; and what is
  UNVERIFIED.
- **No expect.json, check.mjs or fixture**: the mirror task ends in a PDF, which the tool's checker does not read
  (views are not in IFC, ifc-map.md §8; whether the other program's PDF keeps text as text is UNVERIFIED,
  behaviour-map.md §24). The mirror task ends in a self-check list instead (`- [ ]` lines,
  bim/tests/lesson-p2a-a-contract.test.mjs).

## Words the lesson quotes from the tool (bim/tests/lesson-p2a-words.test.mjs)

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), a tool and one of its
modes ("Tool ▸ mode"), or "Family: Type" names, except these, which are not the tool's (values typed, names the lesson
gives):

- TR: Parapet ayrıntısı, Kesit 1, Görünüş 1, Ayrıntı 1, 3B 1, …
- EN: Parapet detail, Section 1, Elevation 1, Detail 1, 3D 1, …

## The tool and this lesson

("Section 1" and the like are the names the tool gives a new view; … is the view's menu button in the tree.)

- The views' interface is on the tool: the tree by kind, view tabs, the view strip, the view tools (Section, Elevation,
  Callout, Camera), New plan…, New drafting view…, the view menu (duplicates, templates), the view properties and the
  PDF dialog. bim/tests/bench/lessons-p2a-tutorials.mjs follows this tutorial's main steps through the interface.
- Where the lesson follows the tool rather than a BimApp page: a section's depth is dragged with the round handle on
  the far edge of its box, after a click on its line (BimApp drags the crop's controls); a 3D view's section box is set
  by its two corners' numbers in the view's properties (BimApp drags its controls); boxes (callouts, crop) are made by
  two clicks; a dependent copy is named "Level 0 - 1"; a camera with Perspective cleared is drawn in parallel
  projection. 3D views are not written to the PDF (p2a-spec §4.7).
- Turkish: a view is a "görünüm" and an elevation a "görünüş" (strings.js, settled in P2a), the drafting view a
  "çizim görünümü".
